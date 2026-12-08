from django.urls import path

from .views import LogoutView, MeView, MvugiraTokenObtainPairView, MvugiraTokenRefreshView

urlpatterns = [
    path("token/", MvugiraTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", MvugiraTokenRefreshView.as_view(), name="token_refresh"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("me/", MeView.as_view(), name="me"),
]
