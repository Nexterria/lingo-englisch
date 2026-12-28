import { getChat } from "@/actions/chat";
import { t } from "@/lib/i18n";

import { ChatView } from "./chat-view";

export const metadata = { title: t.chat.title };

const ChatPage = async () => {
  const initial = await getChat();
  return <ChatView initial={initial} />;
};

export default ChatPage;
