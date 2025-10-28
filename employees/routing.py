from django.urls import re_path
from .consumers import *

websocket_urlpatterns = [
    re_path(r'ws/group/(?P<group_id>\w+)/$', GroupChatConsumer.as_asgi()),
    re_path(r'ws/chat/(?P<room_name>[0-9a-f-]+)/$', ChatConsumer.as_asgi()),
]