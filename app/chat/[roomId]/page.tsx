"use client";

import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Send, User, ChevronLeft, Loader2, ShieldCheck, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PusherClient from "pusher-js";

interface Message {
  id: string;
  content: string;
  senderId: string;
  createdAt: string;
  sender: {
    username: string;
  };
}

export default function ChatRoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params.roomId as string;

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [roomName, setRoomName] = useState("Conversation");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Hook 1: Load Message History from the API
  useEffect(() => {
    const fetchRoomData = async () => {
      try {
        setIsLoading(true);
        const res = await fetch(`/api/rooms/${roomId}`);
        if (!res.ok) throw new Error("Failed to load room data");
        
        const data = await res.json();

        if (Array.isArray(data)) {
          setMessages(data);
        } else if (data && typeof data === 'object') {
          setMessages(data.messages || []);
          if (data.name) setRoomName(data.name);
        }
      } catch (err) {
        console.error("Error reading room payload:", err);
      } finally {
        setIsLoading(false);
      }
    };

    if (roomId) fetchRoomData();
  }, [roomId]);

  // Hook 2: Subscribe to Real-Time Broadcast Stream via Pusher
  useEffect(() => {
    if (!roomId) return;
    console.log("🔌 Initializing Pusher Client connection with key:", process.env.NEXT_PUBLIC_PUSHER_KEY);

    const pusher = new PusherClient(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    });

    const channel = pusher.subscribe(roomId);

    pusher.connection.bind('connected', () => {
      console.log("💚 BROWSER SUCCESSFULLY CONNECTED TO PUSHER PIPELINE!");
    });

    channel.bind("incoming-message", (incomingMsg: Message) => {
      console.log("📥 Client caught broadcasted event stream payload:", incomingMsg);
      setMessages((prev) => {
        if (prev.some((msg) => msg.id === incomingMsg.id)) return prev;
        return [...prev, incomingMsg];
      });
    });

    return () => {
      channel.unbind_all();
      channel.unsubscribe();
      pusher.disconnect();
    };
  }, [roomId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const textToSend = newMessage;
    setNewMessage("");

    try {
      const res = await fetch(`/api/rooms/${roomId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: textToSend }),
      });

      if (res.ok) {
        const freshMsg = await res.json();
        setMessages((prev) => {
          if (prev.some((msg) => msg.id === freshMsg.id)) return prev;
          return [...prev, freshMsg];
        });
      }
    } catch (err) {
      console.error("Failed to transmit message", err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-black">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
        <p className="mt-2 text-sm text-slate-400 font-medium animate-pulse">Opening secure channel link...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col h-full bg-black overflow-hidden">
      
      {/* 1. PREMIUM HEADER BAR */}
      <header className="flex h-16 items-center border-b border-slate-900 bg-zinc-950/80 px-6 justify-between backdrop-blur-md z-10 shadow-sm shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <Button 
            variant="ghost" 
            size="icon" 
            className="md:hidden h-9 w-9 rounded-xl text-slate-400 hover:bg-zinc-900 hover:text-slate-100" 
            onClick={() => router.push("/chat")}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          
          {/* Profile Icon wrapper */}
          <div className="relative h-10 w-10 rounded-full bg-gradient-to-tr from-zinc-800 to-zinc-700 text-slate-100 font-bold text-sm uppercase flex items-center justify-center shadow-inner shrink-0">
            {roomName ? roomName[0] : <User className="h-4 w-4" />}
            {/* Online indicator node badge */}
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-black bg-emerald-500 ring-1 ring-emerald-400 animate-pulse" />
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-50 truncate leading-none">{roomName}</h2>
            <p className="text-[11px] text-emerald-500 font-medium mt-1.5 tracking-wide flex items-center gap-1">
              <span className="h-1 w-1 rounded-full bg-emerald-500 inline-block" /> Connection Active
            </p>
          </div>
        </div>

        {/* Header Action utility icons */}
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-slate-500 hover:text-slate-300">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
          </Button>
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-slate-500 hover:text-slate-300">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* 2. CHAT HISTORY CONTAINER SHELF */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center p-8">
            <div className="h-12 w-12 rounded-2xl bg-zinc-950 flex items-center justify-center text-slate-600 mb-3 border border-dashed border-zinc-800">
              💬
            </div>
            <p className="text-sm font-medium text-slate-200">No message logs found</p>
            <p className="text-xs text-slate-500 mt-1 max-w-[200px]">Say hello to clear the ice and begin real-time delivery.</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div 
              key={msg.id} 
              className="flex items-start gap-3 max-w-[85%] sm:max-w-[75%] animate-in fade-in slide-in-from-bottom-1 duration-200 group"
            >
              {/* Dynamic user letter profile badge next to every text block */}
              <div className="h-8 w-8 rounded-xl bg-zinc-900 border border-zinc-800 text-slate-300 text-xs font-bold flex items-center justify-center uppercase shrink-0 mt-0.5 shadow-sm">
                {msg.sender?.username ? msg.sender.username[0] : "?"}
              </div>

              <div className="flex flex-col gap-1.5 min-w-0">
                <div className="flex items-center gap-2 px-0.5">
                  <span className="text-xs font-semibold text-slate-200 truncate">
                    {msg.sender?.username || "Anonymous User"}
                  </span>
                  <span className="text-[9px] font-medium text-slate-500 tracking-wider">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                
                <div className="rounded-2xl rounded-tl-sm px-4 py-2.5 bg-zinc-950 border border-zinc-900 text-slate-100 text-sm shadow-sm leading-relaxed break-words">
                  {msg.content}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* 3. FLOATING ENTRY TYPING INPUT CONTAINER */}
      <footer className="p-4 bg-zinc-950/80 backdrop-blur-md border-t border-slate-900 shrink-0">
        <form 
          onSubmit={handleSendMessage} 
          className="flex items-center gap-2 max-w-5xl mx-auto relative bg-black border border-zinc-800 rounded-2xl p-1.5 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500/80 transition duration-200"
        >
          <Input
            type="text"
            placeholder="Type your secure message here..."
            className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-sm h-10 px-3 text-slate-100 placeholder:text-slate-500 shadow-none"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
          />
          <Button 
            type="submit" 
            size="sm" 
            className="h-10 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold flex items-center justify-center gap-1.5 shadow-sm transition duration-150 shrink-0"
            disabled={!newMessage.trim()}
          >
            <span className="hidden sm:inline text-xs">Send</span>
            <Send className="h-3.5 w-3.5" />
          </Button>
        </form>
      </footer>
    </div>
  );
}