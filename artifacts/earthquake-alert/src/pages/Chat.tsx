import { useParams } from "wouter";
import { useFirebaseUser } from "@/lib/firebaseUser";
import { useUserLocation } from "@/hooks/useLocation";
import { UserRegistration } from "@/components/chat/UserRegistration";
import { UserList } from "@/components/chat/UserList";
import { ChatRoom } from "@/components/chat/ChatRoom";

export default function Chat() {
  const { user } = useFirebaseUser();
  const { userId } = useParams<{ userId?: string }>();
  const { location } = useUserLocation();

  if (!user) {
    return (
      <div className="h-[calc(100vh-56px)] md:h-screen">
        <UserRegistration />
      </div>
    );
  }

  if (userId) {
    return (
      <div className="h-[calc(100vh-56px)] md:h-screen flex flex-col">
        <ChatRoom
          otherUserId={userId}
          myLocation={location ?? undefined}
        />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-56px)] md:h-screen flex flex-col">
      <UserList />
    </div>
  );
}
