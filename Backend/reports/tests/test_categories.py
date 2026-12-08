"""Types de VBG : liste fermée imposée par le modèle et l'API."""
from django.core.cache import cache
from rest_framework.test import APITestCase

# Liste du cahier des charges §2.1, recopiée mot pour mot (volontairement en dur :
# si un code change dans le modèle, ce test doit le signaler).
CATEGORY_CODES = [
    "HARCELEMENT",
    "VIOLENCE_PHYSIQUE",
    "VIOLENCE_SEXUELLE",
    "VIOLENCE_PSYCHOLOGIQUE",
    "VIOLENCE_ECONOMIQUE",
    "ABUS_DE_POUVOIR",
    "MARIAGE_FORCE_PRECOCE",
    "AUTRE",
]


class CategoryValidationTests(APITestCase):
    def setUp(self):
        cache.clear()  # remet à zéro le compteur de throttling entre les tests

    def _payload(self, category: str) -> dict:
        return {
            "is_anonymous": True,
            "sector": "SCHOOL",
            "category": category,
            "description": "Un cas signalé.",
        }

    def test_rejects_free_text_category(self):
        response = self.client.post(
            "/api/public/reports/", self._payload("Harcèlement sexuel"), format="multipart"
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("category", response.data)

    def test_accepts_each_category(self):
        for code in CATEGORY_CODES:
            with self.subTest(code=code):
                response = self.client.post(
                    "/api/public/reports/", self._payload(code), format="multipart"
                )
                self.assertEqual(response.status_code, 201, response.data)
