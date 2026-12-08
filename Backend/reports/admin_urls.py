from django.urls import path
from rest_framework.routers import SimpleRouter

from .views import AdminReportViewSet, AdminStatsView

router = SimpleRouter()
router.register("reports", AdminReportViewSet, basename="admin-report")

urlpatterns = [
    path("stats/", AdminStatsView.as_view(), name="admin-stats"),
] + router.urls
