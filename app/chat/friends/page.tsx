"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Check, X, UserMinus, MessageSquare, Users, Clock, Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Friend {
  friendshipId: string;
  id: string;
  username: string;
  avatarUrl: string | null;
  isOnline: boolean;
}

export default function FriendsDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"active" | "incoming" | "search">("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [globalUsers, setGlobalUsers] = useState<any[]>([]);
  const [friendsData, setFriendsData] = useState<{
    activeFriends: Friend[];
    incomingRequests: Friend[];
    outgoingRequests: Friend[];
  }>({ activeFriends: [], incomingRequests: [], outgoingRequests: [] });

  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);

  // Hook 1: Fetch relationships state mapping on mount
  const fetchSocialState = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/friends");
      if (res.ok) {
        const data = await res.json();
        setFriendsData(data);
      }
    } catch (err) {
      console.error("Failed to load friend states:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSocialState();
  }, []);

  // Hook 2: Debounced global directory query logic
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (!searchQuery.trim() || activeTab !== "search") {
        setGlobalUsers([]);
        return;
      }
      try {
        setIsSearching(true);
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setGlobalUsers(data);
        }
      } catch (err) {
        console.error("Directory lookup failure:", err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, activeTab]);

  // Social Actions: Send, Accept, Decline, Remove
  const handleSendRequest = async (targetUserId: string) => {
    try {
      const res = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId }),
      });
      if (res.ok) {
        alert("Friend request transmitted successfully!");
        fetchSocialState();
      } else {
        const errData = await res.json();
        alert(errData.error || "Failed to send request.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAcceptRequest = async (friendshipId: string) => {
    try {
      const res = await fetch("/api/friends", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendshipId }),
      });
      if (res.ok) {
        fetchSocialState();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSeverConnection = async (friendshipId: string) => {
    try {
      const res = await fetch("/api/friends", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendshipId }),
      });
      if (res.ok) {
        fetchSocialState();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartChat = async (targetUserId: string) => {
    try {
      const response = await fetch("/api/rooms/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId }),
      });
      const data = await response.json();
      if (response.ok && data.roomId) {
        router.push(`/chat/${data.roomId}`);
      }
    } catch (err) {
      console.error("Failed to route to conversation channel:", err);
    }
  };

  return (
    <div className="flex flex-1 flex-col bg-slate-50 dark:bg-slate-950 p-6 overflow-y-auto">
      {/* Upper Navigation Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">Social Portal</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage friendships, incoming requests, and connect with other users.</p>
        </div>
        
        {/* Tab Controls */}
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-xl self-start md:self-auto">
          <Button variant={activeTab === "active" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("active")} className="rounded-lg gap-2">
            <Users className="h-4 w-4" /> Active ({friendsData.activeFriends.length})
          </Button>
          <Button variant={activeTab === "incoming" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("incoming")} className="rounded-lg gap-2 relative">
            <Clock className="h-4 w-4" /> Invites
            {friendsData.incomingRequests.length > 0 && (
              <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-[10px] font-bold text-white rounded-full flex items-center justify-center animate-pulse">
                {friendsData.incomingRequests.length}
              </span>
            )}
          </Button>
          <Button variant={activeTab === "search" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("search")} className="rounded-lg gap-2">
            <UserPlus className="h-4 w-4" /> Find Members
          </Button>
        </div>
      </div>

      {/* Main Content Areas */}
      <div className="mt-6 flex-1 flex flex-col">
        {isLoading ? (
          <div className="flex flex-1 items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : activeTab === "active" ? (
          /* Active Friends List Frame */
          friendsData.activeFriends.length === 0 ? (
            <div className="text-center p-12 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 opacity-60">
              <Users className="h-12 w-12 mx-auto text-slate-400 mb-3" />
              <p className="text-sm font-medium">Your active friends list is currently empty.</p>
              <p className="text-xs text-slate-400 mt-1">Head over to the \"Find Members\" tab to add peers!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {friendsData.activeFriends.map((friend) => (
                <div key={friend.id} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-10 w-10 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center border text-slate-600 font-bold uppercase shrink-0">
                      {friend.username[0]}
                      <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900 ${friend.isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate text-slate-900 dark:text-slate-50">{friend.username}</p>
                      <p className="text-xs text-muted-foreground">{friend.isOnline ? "Online now" : "Offline"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button size="icon" variant="ghost" onClick={() => handleStartChat(friend.id)} className="h-8 w-8 rounded-lg text-primary hover:bg-primary/10">
                      <MessageSquare className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleSeverConnection(friend.friendshipId)} className="h-8 w-8 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20">
                      <UserMinus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === "incoming" ? (
          /* Incoming/Outgoing Invitations Frame */
          friendsData.incomingRequests.length === 0 && friendsData.outgoingRequests.length === 0 ? (
            <div className="text-center p-12 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 opacity-60">
              <Clock className="h-12 w-12 mx-auto text-slate-400 mb-3" />
              <p className="text-sm font-medium">No pending requests found.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {friendsData.incomingRequests.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Incoming Invites ({friendsData.incomingRequests.length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {friendsData.incomingRequests.map((req) => (
                      <div key={req.id} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between shadow-sm">
                        <span className="text-sm font-medium text-slate-900 dark:text-slate-50">{req.username}</span>
                        <div className="flex items-center gap-2">
                          <Button size="sm" onClick={() => handleAcceptRequest(req.friendshipId)} className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white gap-1"><Check className="h-3.5 w-3.5"/> Accept</Button>
                          <Button size="icon" variant="ghost" onClick={() => handleSeverConnection(req.friendshipId)} className="h-8 w-8 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20"><X className="h-4 w-4"/></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {friendsData.outgoingRequests.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sent by You ({friendsData.outgoingRequests.length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {friendsData.outgoingRequests.map((req) => (
                      <div key={req.id} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between opacity-80 shadow-sm">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{req.username}</span>
                        <Button size="sm" variant="outline" onClick={() => handleSeverConnection(req.friendshipId)} className="h-8 rounded-lg text-xs gap-1 border-slate-200 dark:border-slate-700"><X className="h-3 w-3" /> Cancel</Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        ) : (
          /* Global Users Directory Finder Frame */
          <div className="space-y-4 flex-1 flex flex-col">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input type="text" placeholder="Type a username to discover..." className="pl-10 bg-white dark:bg-slate-900" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>

            {isSearching ? (
              <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
            ) : globalUsers.length === 0 ? (
              searchQuery.trim() ? (
                <p className="text-sm text-slate-500 italic">No community members match that string segment.</p>
              ) : (
                <p className="text-sm text-slate-400 italic">Type a name above to search the global database.</p>
              )
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 flex-1 content-start">
                {globalUsers.map((user) => {
                  // Optimization UI: Hide action button if already active friend
                  const isFriend = friendsData.activeFriends.some(f => f.id === user.id);
                  const isSent = friendsData.outgoingRequests.some(r => r.id === user.id);
                  const isReceived = friendsData.incomingRequests.some(r => r.id === user.id);

                  return (
                    <div key={user.id} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between shadow-sm">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">{user.username}</span>
                      {isFriend ? (
                        <Button size="sm" variant="secondary" disabled className="h-8 text-xs rounded-lg">Connected</Button>
                      ) : isSent ? (
                        <Button size="sm" variant="outline" disabled className="h-8 text-xs rounded-lg">Pending</Button>
                      ) : isReceived ? (
                        <Button size="sm" onClick={() => setActiveTab("incoming")} className="h-8 text-xs bg-amber-500 hover:bg-amber-600 text-white rounded-lg">Review Invite</Button>
                      ) : (
                        <Button size="sm" onClick={() => handleSendRequest(user.id)} className="h-8 text-xs bg-primary hover:bg-primary/90 rounded-lg gap-1"><UserPlus className="h-3 w-3" /> Add Friend</Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}