from django.contrib.auth.views import LogoutView
from django.urls import path
from study import accounts, views, legacy

urlpatterns = [
    path("sw.js", views.service_worker),
    path("sync/", views.sync_status),
    path("", views.home),
    path("logout/", LogoutView.as_view()),
    *[
        path(mode + "/", accounts.account, {"mode": mode})
        for mode in ("login", "register", "recover")
    ],
    path("practice/<int:k>/", views.practice, name="practice"),
    path("retry/<int:k>/<int:parent>/", views.practice),
    path("records/", views.records),
    path("report/<int:pk>/", views.report, name="report"),
    path("read/<int:i>/", views.read_page),
    path("video/<int:i>/", views.video),
    path("transfer/", legacy.transfer),
    path("export/", legacy.export),
    path("backup/<int:pk>/", legacy.download),
]
