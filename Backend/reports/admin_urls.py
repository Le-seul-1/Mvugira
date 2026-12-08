from django.urls import path
from rest_framework.routers import SimpleRouter

from .views import AccessLogViewSet, AdminReportViewSet, AdminStatsView

router = SimpleRouter()
router.register("reports", AdminReportViewSet, basename="admin-report")
router.register("access-logs", AccessLogViewSet, basename="admin-access-log")

urlpatterns = [
    path("stats/", AdminStatsView.as_view(), name="admin-stats"),
] + router.urls
