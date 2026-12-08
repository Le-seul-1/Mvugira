from django.urls import path
from rest_framework.routers import SimpleRouter

from .views import PartnerReportViewSet, PartnerStatsView

router = SimpleRouter()
router.register("reports", PartnerReportViewSet, basename="partner-report")

urlpatterns = [
    path("stats/", PartnerStatsView.as_view(), name="partner-stats"),
] + router.urls
