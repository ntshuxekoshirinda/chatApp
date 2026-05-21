"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Search, User, MessageSquare, Loader2, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";



interface SidebarRoom {
  id: string;
  updatedAt: string;
  otherUser: {
    id: string;
    username: string;
  };
  lastMessage: {
    content: string;
    createdAt: string;
    senderName: string;
  } | null;
}

interface UserSearchResult {
  id: string;
  username: string;
}

export default function ChatSidebarLayout() {
  const router = useRouter();
  const params = useParams();
  const currentRoomId = params.roomId as string;

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [conversations, setConversations] = useState<SidebarRoom[]>([]);
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);
  const [isSearching, setIsSearching] = useState(false);

  // Load active conversation feed history from backend
  useEffect(() => {
    const fetchActiveRooms = async () => {
      try {
        setIsLoadingRooms(true);
        const res = await fetch("/api/rooms");
        if (res.ok) {
          const data = await res.json();
          setConversations(data);
        }
      } catch (err) {
        console.error("Failed to populate chat feed history:", err);
      } finally {
        setIsLoadingRooms(false);
      }
    };

    fetchActiveRooms();
  }, [currentRoomId]); // Re-run to update preview snippets when moving between rooms

  // Handle live global directory searching
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        return;
      }

      try {
        setIsSearching(true);
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
        }
      } catch (err) {
        console.error("Directory search crash:", err);
      } finally {
        setIsSearching(false);
      }
    }, 300); // 300ms debounce buffer to prevent database hammering

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const handleSelectUser = async (targetUserId: string) => {
    try {
      setSearchQuery("");
      setSearchResults([]);
      
      const response = await fetch("/api/rooms/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId }),
      });
      const data = await response.json();

      if (response.ok && data.roomId) {
        router.push(`/chat/${data.roomId}`);
      }
    } catch (error) {
      console.error("Failed to link chat session path:", error);
    }
  };

  return (
    <div className="flex h-full w-full md:w-80 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 shrink-0">
      {/* Header Search Shell */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Messages</h1>
          
          {/* Friends Portal Redirect Button */}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => router.push("/chat/friends")} 
            className="text-xs h-8 rounded-xl gap-1.5 border-slate-200 dark:border-slate-700"
          >
            <Users className="h-3.5 w-3.5 text-primary" />
            Friends Hub
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            type="text"
            placeholder="Search users to chat..."
            className="pl-9 bg-slate-50 dark:bg-slate-950"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      

      {/* Directory Search Results Overlays */}
      <div className="flex-1 overflow-y-auto">
        {searchQuery.trim().length > 0 ? (
          <div className="p-2 space-y-1">
            <p className="text-[11px] font-semibold text-slate-400 px-2 uppercase tracking-wider">Search Results</p>
            {isSearching ? (
              <div className="flex items-center justify-center p-4">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              </div>
            ) : searchResults.length === 0 ? (
              <p className="text-xs text-slate-500 italic p-2">No users match that username.</p>
            ) : (
              searchResults.map((user) => (
                <button
                  key={user.id}
                  onClick={() => handleSelectUser(user.id)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <User className="h-3.5 w-3.5" />
                  </div>
                  <span className="font-medium">{user.username}</span>
                </button>
              ))
            )}
          </div>
        ) : (
          /* Active Chat Feed History Thread Stream */
          <div className="p-2 space-y-1">
            <p className="text-[11px] font-semibold text-slate-400 px-2 uppercase tracking-wider mb-2">Recent Chats</p>
            
            {isLoadingRooms ? (
              <div className="flex flex-col items-center justify-center p-8 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground opacity-60" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-6 opacity-60 mt-4">
                <MessageSquare className="h-8 w-8 text-slate-400 mb-2" />
                <p className="text-xs text-slate-500">Your chat history is empty.</p>
                <p className="text-[11px] text-slate-400 max-w-[180px] mt-1">Search for a user above to start your first conversation!</p>
              </div>
            ) : (
              conversations.map((room) => {
                const isActive = currentRoomId === room.id;
                return (
                  <button
                    key={room.id}
                    onClick={() => router.push(`/chat/${room.id}`)}
                    className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition border ${
                      isActive
                        ? "bg-primary/10 border-primary/20 text-primary"
                        : "bg-transparent border-transparent text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full shrink-0 ${
                      isActive ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                    }`}>
                      <User className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between">
                        <span className="font-semibold text-sm truncate text-slate-900 dark:text-slate-100">
                          {room.otherUser.username}
                        </span>
                        {room.lastMessage && (
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {new Date(room.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      <p className={`text-xs truncate mt-0.5 ${isActive ? "text-primary/80" : "text-slate-500 dark:text-slate-400"}`}>
                        {room.lastMessage 
                          ? `${room.lastMessage.senderName === room.otherUser.username ? "" : "You: "}${room.lastMessage.content}`
                          : "No messages yet"}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}