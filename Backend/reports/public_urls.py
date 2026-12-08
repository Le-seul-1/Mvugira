from django.urls import path

from .views import PublicReportCreateView, PublicReportTrackView

urlpatterns = [
    path("reports/", PublicReportCreateView.as_view(), name="public-report-create"),
    path(
        "reports/track/<str:tracking_code>/",
        PublicReportTrackView.as_view(),
        name="public-report-track",
    ),
]
