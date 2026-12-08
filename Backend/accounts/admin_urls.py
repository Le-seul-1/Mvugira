from rest_framework.routers import SimpleRouter

from .views import PartnerOrganizationViewSet, UserViewSet

router = SimpleRouter()
router.register("partners", PartnerOrganizationViewSet, basename="partner")
router.register("users", UserViewSet, basename="user")

urlpatterns = router.urls
