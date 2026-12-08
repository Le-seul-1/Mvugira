from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    # Authentification JWT (token, refresh, profil).
    path("api/auth/", include("accounts.urls")),
    # Gestion Mvugira : partenaires, comptes, signalements, statistiques.
    path("api/admin/", include("accounts.admin_urls")),
    path("api/admin/", include("reports.admin_urls")),
    # Espace partenaire : uniquement les signalements assignés.
    path("api/partner/", include("reports.partner_urls")),
    # Espace public / anonyme : création et suivi par code.
    path("api/public/", include("reports.public_urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
