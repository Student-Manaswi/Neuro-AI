from django.urls import path
from .views import AnalyzeBrainView

urlpatterns = [
    path('predict/', AnalyzeBrainView.as_view(), name='predict'),
]