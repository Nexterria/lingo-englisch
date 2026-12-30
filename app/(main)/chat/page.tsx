import { getChat } from "@/actions/chat";
import { isChatMode } from "@/lib/ai/prompts";
import { t } from "@/lib/i18n";

import { ChatView } from "./chat-view";

export const metadata = { title: t.chat.title };

const ChatPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) => {
  const [initial, { mode = "" }] = await Promise.all([getChat(), searchParams]);
  return (
    <ChatView
      initial={initial}
      initialMode={isChatMode(mode) ? mode : undefined}
    />
  );
};

export default ChatPage;
