from rest_framework.routers import SimpleRouter

from .views import PartnerReportViewSet

router = SimpleRouter()
router.register("reports", PartnerReportViewSet, basename="partner-report")

urlpatterns = router.urls
