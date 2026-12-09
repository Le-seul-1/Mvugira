"""Répare les identités restées en clair après l'ajout du chiffrement (0003).

Idempotente : une valeur déjà chiffrée est laissée telle quelle. Utilise du SQL
brut pour ne pas déclencher le chiffrement du champ historique à la lecture.
"""
from django.db import migrations


def encrypt_plaintext_identity(apps, schema_editor):
    from cryptography.fernet import Fernet, InvalidToken
    from django.conf import settings

    fernet = Fernet(settings.FIELD_ENCRYPTION_KEY)
    connection = schema_editor.connection
    with connection.cursor() as cursor:
        cursor.execute("SELECT id, reporter_name, reporter_contact FROM reports_report")
        rows = cursor.fetchall()
        for pk, name, contact in rows:
            updates = {}
            for column, value in (("reporter_name", name), ("reporter_contact", contact)):
                if not value:
                    continue
                try:
                    fernet.decrypt(value.encode())
                except InvalidToken:
                    updates[column] = fernet.encrypt(value.encode()).decode()
            if updates:
                assignments = ", ".join(f"{column}=%s" for column in updates)
                cursor.execute(
                    f"UPDATE reports_report SET {assignments} WHERE id=%s",
                    [*updates.values(), pk],
                )


class Migration(migrations.Migration):

    dependencies = [
        ("reports", "0010_clear_evidence_original_name"),
    ]

    operations = [
        migrations.RunPython(encrypt_plaintext_identity, migrations.RunPython.noop),
    ]
