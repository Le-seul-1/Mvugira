"""Efface les noms de fichiers d'origine déjà enregistrés (ex. « IMG_Aline.jpg »).

Depuis la tâche 13 bis, ``Evidence.original_name`` n'est plus rempli ; cette
migration retire aussi les noms stockés avant ce changement.
"""
from django.db import migrations


def clear_original_names(apps, schema_editor):
    Evidence = apps.get_model("reports", "Evidence")
    Evidence.objects.exclude(original_name="").update(original_name="")


class Migration(migrations.Migration):
    dependencies = [("reports", "0009_report_purged_at")]

    operations = [migrations.RunPython(clear_original_names, migrations.RunPython.noop)]
