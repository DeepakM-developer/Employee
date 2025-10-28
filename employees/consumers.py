import json
from channels.generic.websocket import AsyncWebsocketConsumer
from asgiref.sync import sync_to_async
from django.utils.timezone import localtime
from employees.models import Employee  # Import your custom User model
from .models import GroupChat, GroupMessage, Message
from channels.db import database_sync_to_async

class GroupChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        try:
            user = self.scope['user']
            if user.is_authenticated:
                self.user = user
                self.group_id = self.scope["url_route"]["kwargs"]["group_id"]
                self.room_group_name = f"group_{self.group_id}"

                # Validate group exists
                if not await self.group_exists(self.group_id):
                    await self.close(code=4001)
                    return

                await self.channel_layer.group_add(
                    self.room_group_name,
                    self.channel_name
                )
                await self.accept()
                
                # Send connection confirmation
                await self.send(text_data=json.dumps({
                    "type": "connection_established",
                    "message": "Group chat connected successfully"
                }))
            else:
                await self.close(code=4003)
        except Exception as e:
            print(f"Group chat connection error: {e}")
            await self.close(code=4000)

    async def disconnect(self, close_code):
        if hasattr(self, "room_group_name"):
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
            
            # Handle heartbeat
            if data.get("type") == "heartbeat":
                await self.send(text_data=json.dumps({
                    "type": "heartbeat",
                    "message": "pong"
                }))
                return
            
            message = data.get("message", "")

            if message and message.strip():
                msg_obj = await self.save_group_message(self.group_id, self.user.id, message)
                if msg_obj:
                    timestamp = localtime(msg_obj.timestamp).strftime("%H:%M")

                    name = ""

                    if self.user.nickname:
                        name = self.user.nickname
                    else:
                        name = self.user.username
                    
                    message_data = {
                        "type": "group_message",
                        "content": msg_obj.text,
                        "sender_id": self.user.id,
                        "sender_name": "Admin" if self.user.is_superuser else name,
                        "profile": self.user.profile_picture.url,
                        "is_superuser": self.user.is_superuser,
                        "timestamp": timestamp
                    }
                    
                    await self.channel_layer.group_send(
                        self.room_group_name,
                        message_data
                    )
                else:
                    # Send error back to client
                    await self.send(text_data=json.dumps({
                        "type": "error",
                        "message": "Failed to save message"
                    }))
            else:
                print("Empty message received")
                
        except json.JSONDecodeError as e:
            print(f"Invalid JSON: {e}")
        except Exception as e:
            print(f"Error in receive: {e}")

    async def group_message(self, event):
        await self.send(text_data=json.dumps(event))

    @database_sync_to_async
    def save_group_message(self, group_id, sender_id, message):
        try:
            group = GroupChat.objects.get(id=group_id)
            # Use Employee model instead of User
            sender = Employee.objects.get(id=sender_id)
            return GroupMessage.objects.create(group=group, sender=sender, text=message)
        except GroupChat.DoesNotExist:
            print(f"Group {group_id} does not exist")
            return None
        except Employee.DoesNotExist:
            print(f"Employee {sender_id} does not exist")
            return None
        except Exception as e:
            print(f"Error saving group message: {e}")
            return None

    @database_sync_to_async
    def group_exists(self, group_id):
        try:
            return GroupChat.objects.filter(id=group_id).exists()
        except Exception as e:
            print(f"Error checking group existence: {e}")
            return False


class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        try:
            user = self.scope["user"]

            if user.is_authenticated:
                self.user_id = user.id
                self.other_uuid = str(self.scope["url_route"]["kwargs"]["room_name"])

                if not await self.employee_exists(self.user_id) or not await self.employee_by_uuid_exists(self.other_uuid):
                    await self.close(code=4001)
                    return

                self.user_uuid = str(await self.get_employee_uuid(self.user_id))
                
                self.room_group_name = f"chat_{'_'.join(sorted([self.user_uuid, self.other_uuid]))}"

                await self.channel_layer.group_add(
                    self.room_group_name,
                    self.channel_name
                )
                await self.accept()
                
                # Send connection confirmation
                await self.send(text_data=json.dumps({
                    "type": "connection_established",
                    "message": "Chat connected successfully"
                }))
            else:
                await self.close(code=4003)
        except Exception as e:
            print(f"Chat connection error: {e}")
            await self.close(code=4000)

    async def disconnect(self, close_code):
        if hasattr(self, "room_group_name"):
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
            
            # Handle heartbeat
            if data.get("type") == "heartbeat":
                await self.send(text_data=json.dumps({
                    "type": "heartbeat",
                    "message": "pong"
                }))
                return
            
            message = data.get("message")
            sender_uuid = data.get("sender_uuid")

            # Security check: sender must match connected user
            if sender_uuid != self.user_uuid:
                await self.send(text_data=json.dumps({
                    "error": "Unauthorized sender"
                }))
                return

            saved_message = await self.save_message(self.user_id, self.other_uuid, message)

            if saved_message:
                # Serialize the message for response
                serialized_message = {
                    "uuid": str(saved_message.uuid),
                    "sender": str(saved_message.sender.uuid),
                    "username": str(saved_message.sender.nickname) if saved_message.sender.nickname else str(saved_message.sender.username),
                    "receiver": str(saved_message.receiver.uuid),
                    "content": saved_message.content,
                    "timestamp": saved_message.timestamp.isoformat(),
                    "profile": saved_message.sender.profile_picture.url,
                    "is_read": saved_message.is_read,
                }

                # Broadcast message to group
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        "type": "chat_message",
                        "message": serialized_message
                    }
                )
        except json.JSONDecodeError:
            print("Invalid JSON received in chat")
        except Exception as e:
            print(f"Error in chat receive: {e}")

    async def chat_message(self, event):
        await self.send(text_data=json.dumps(event["message"]))

    @database_sync_to_async
    def get_employee_uuid(self, user_id):
        try:
            emp = Employee.objects.get(id=user_id)
            return emp.uuid
        except Employee.DoesNotExist:
            return None

    @database_sync_to_async
    def employee_exists(self, user_id):
        return Employee.objects.filter(id=user_id).exists()

    @database_sync_to_async
    def employee_by_uuid_exists(self, employee_uuid):
        return Employee.objects.filter(uuid=employee_uuid).exists()

    @database_sync_to_async
    def save_message(self, sender_id, receiver_uuid, message):
        try:
            sender = Employee.objects.get(id=sender_id)
            receiver = Employee.objects.get(uuid=receiver_uuid)
            return Message.objects.create(
                sender=sender,
                receiver=receiver,
                content=message
            )
        except Employee.DoesNotExist:
            return None