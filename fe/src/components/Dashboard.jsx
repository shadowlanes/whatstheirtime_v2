import { useState, useEffect, useCallback } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Button } from "@/components/ui/button";
import { Plus, Menu, LogOut } from "lucide-react";
import { FriendCard } from "./FriendCard";
import { FriendModal } from "./FriendModal";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { YouCard } from "./YouCard";
import { UserLocationModal } from "./UserLocationModal";
import { refreshWeatherForCity } from "@/utils/weatherUtils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

export function Dashboard({ user, onSignOut }) {
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states
  const [friendModalOpen, setFriendModalOpen] = useState(false);
  const [editingFriend, setEditingFriend] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingFriend, setDeletingFriend] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Ticker state for updating times
  const [, setTick] = useState(0);

  // Time offset state for scrubber
  const [timeOffsetMinutes, setTimeOffsetMinutes] = useState(0);

  // User location state
  const [userLocation, setUserLocation] = useState(null);
  const [userLocationModalOpen, setUserLocationModalOpen] = useState(false);
  const [isScrubberVisible, setIsScrubberVisible] = useState(false);

  // DnD sensors: mouse drags the handle; on touch, long-press a row to reorder
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 300,
        tolerance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Fetch friends
  const fetchFriends = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/friends`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch friends");
      const data = await response.json();
      setFriends(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch user location
  const fetchUserLocation = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/user/location`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch user location");
      const data = await response.json();
      setUserLocation(data.city ? data : null);
    } catch (err) {
      console.error("Error fetching user location:", err);
      setUserLocation(null);
    }
  }, []);

  useEffect(() => {
    fetchFriends();
    fetchUserLocation();
  }, [fetchFriends, fetchUserLocation]);

  // Reset time offset to "Now" on mount
  useEffect(() => {
    setTimeOffsetMinutes(0);
  }, []);

  // Ticker to update times every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // Refresh weather for all friends every 60 minutes
  useEffect(() => {
    const refreshAllWeather = async () => {
      friends.forEach((friend) => {
        refreshWeatherForCity(friend.city).catch((err) =>
          console.error(`Error refreshing weather for ${friend.city}:`, err)
        );
      });
    };

    // Refresh immediately on mount
    refreshAllWeather();

    // Set up interval for 60 minutes (3,600,000 ms)
    const SIXTY_MINUTES = 60 * 60 * 1000;
    const interval = setInterval(refreshAllWeather, SIXTY_MINUTES);

    return () => clearInterval(interval);
  }, [friends]);

  // Create friend
  const handleCreateFriend = async (friendData) => {
    try {
      const response = await fetch(`${API_URL}/api/friends`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(friendData),
      });
      if (!response.ok) throw new Error("Failed to create friend");
      const newFriend = await response.json();
      setFriends((prev) => [...prev, newFriend]);
    } catch (err) {
      setError(err.message);
    }
  };

  // Update friend
  const handleUpdateFriend = async (friendData) => {
    try {
      const response = await fetch(`${API_URL}/api/friends/${friendData.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(friendData),
      });
      if (!response.ok) throw new Error("Failed to update friend");
      const updatedFriend = await response.json();
      setFriends((prev) =>
        prev.map((f) => (f.id === updatedFriend.id ? updatedFriend : f))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  // Delete friend
  const handleDeleteFriend = async (friend) => {
    try {
      const response = await fetch(`${API_URL}/api/friends/${friend.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to delete friend");
      setFriends((prev) => prev.filter((f) => f.id !== friend.id));
    } catch (err) {
      setError(err.message);
    }
  };

  // Handle save from modal (create or update)
  const handleSaveFriend = (friendData) => {
    if (friendData.id) {
      handleUpdateFriend(friendData);
    } else {
      handleCreateFriend(friendData);
    }
  };

  // Handle drag end for reordering
  const handleDragEnd = async (event) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = friends.findIndex((f) => f.id === active.id);
      const newIndex = friends.findIndex((f) => f.id === over.id);

      const newFriends = arrayMove(friends, oldIndex, newIndex);
      setFriends(newFriends);

      // Persist new order
      const updates = newFriends.map((friend, index) => ({
        id: friend.id,
        order_index: index,
      }));

      try {
        await fetch(`${API_URL}/api/friends/reorder`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(updates),
        });
      } catch {
        // Revert on error
        fetchFriends();
        setError("Failed to save new order");
      }
    }
  };

  // Open edit modal
  const handleEdit = (friend) => {
    setEditingFriend(friend);
    setFriendModalOpen(true);
  };

  // Open delete modal
  const handleDelete = (friend) => {
    setDeletingFriend(friend);
    setDeleteModalOpen(true);
  };

  // Open add modal
  const handleAdd = () => {
    setEditingFriend(null);
    setFriendModalOpen(true);
  };

  // Handle save user location
  const handleSaveUserLocation = async (locationData) => {
    try {
      const response = await fetch(`${API_URL}/api/user/location`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(locationData),
      });
      if (!response.ok) throw new Error("Failed to update location");
      const updated = await response.json();
      setUserLocation(updated.city ? updated : null);
      setUserLocationModalOpen(false);
    } catch (err) {
      setError(err.message);
    }
  };

  // Handle toggle scrubber
  const handleToggleScrubber = () => {
    setIsScrubberVisible(prev => !prev);
  };

  // Calculate stats
  const uniqueTimezones = new Set(friends.map((f) => f.timezone_id)).size;
  const friendsLabel = `${friends.length} ${friends.length === 1 ? "friend" : "friends"}`;
  const zonesLabel = `${uniqueTimezones} ${uniqueTimezones === 1 ? "zone" : "zones"}`;
  const userInitial = (user.name || user.email || "?").trim()[0]?.toUpperCase() || "?";

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-background sticky top-0 z-50">
        <div className="max-w-[960px] mx-auto px-4 md:px-6">
          <div className="h-16 md:h-[72px] border-b-4 border-foreground flex items-center gap-4 md:gap-6">
            <h1 className="font-display font-extrabold text-xl tracking-[-0.02em]">
              whats their time<span className="text-primary">.</span>
            </h1>

            {/* Desktop: stats, avatar, sign out */}
            <div className="hidden md:flex items-center gap-5 ml-auto text-[13px] font-semibold uppercase tracking-[0.06em]">
              <span>{friendsLabel}</span>
              <span>{zonesLabel}</span>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="w-8 h-8 bg-foreground text-background flex items-center justify-center text-[13px] font-bold" title={user.name} aria-hidden="true">
                {userInitial}
              </div>
              <button
                onClick={onSignOut}
                className="h-11 text-sm underline underline-offset-4 hover:text-primary transition-colors"
              >
                Sign out
              </button>
            </div>

            {/* Mobile: avatar + menu */}
            <div className="md:hidden flex items-center gap-1 ml-auto">
              <div className="w-8 h-8 bg-foreground text-background flex items-center justify-center text-[13px] font-bold" aria-hidden="true">
                {userInitial}
              </div>
              <button
                onClick={() => setSettingsOpen(true)}
                className="w-11 h-11 flex items-center justify-center hover:bg-foreground hover:text-background transition-colors"
                aria-label="Menu"
              >
                <Menu className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-[960px] mx-auto px-4 md:px-6 pb-32">
        {/* Error display */}
        {error && (
          <div className="mt-4 p-4 bg-primary text-primary-foreground font-semibold">
            {error}
          </div>
        )}

        {/* Your Time Card */}
        <YouCard
          userLocation={userLocation}
          timeOffsetMinutes={timeOffsetMinutes}
          onTimeOffsetChange={setTimeOffsetMinutes}
          onEdit={() => setUserLocationModalOpen(true)}
          onToggleScrubber={handleToggleScrubber}
          isScrubberVisible={isScrubberVisible}
        />

        {/* Friend List */}
        {friends.length === 0 ? (
          <div className="py-16 md:py-20 border-b border-foreground">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">Friends</p>
            <h3 className="font-display font-extrabold text-4xl md:text-5xl tracking-tight mt-2">No friends yet<span className="text-primary">.</span></h3>
            <p className="text-muted-foreground mt-3 mb-6">
              Add your first friend to start tracking their time!
            </p>
            <Button onClick={handleAdd} className="gap-2">
              <Plus className="h-4 w-4" />
              Add Friend
            </Button>
          </div>
        ) : (
          <>
          {/* Mobile: stats bar above the list */}
          <div className="md:hidden flex justify-between pt-5 pb-2 border-b border-foreground text-xs font-semibold uppercase tracking-[0.06em]">
            <span>{friendsLabel}</span>
            <span>{zonesLabel}</span>
          </div>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={friends.map((f) => f.id)}
              strategy={verticalListSortingStrategy}
            >
              <div>
                {friends.map((friend) => (
                  <FriendCard
                    key={friend.id}
                    friend={friend}
                    timeOffsetMinutes={timeOffsetMinutes}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          </>
        )}
      </main>

      {/* FAB (Floating Action Button) */}
      <button
        onClick={handleAdd}
        className="fixed bottom-4 right-6 md:bottom-8 md:right-8 h-14 md:h-[60px] px-5 md:px-6 bg-primary hover:bg-[#A3000B] text-primary-foreground text-base font-semibold flex items-center justify-center gap-2 transition-colors z-40 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        aria-label="Add Friend"
      >
        <Plus className="h-5 w-5" strokeWidth={2.5} />
        <span>Add friend</span>
      </button>

      {/* Modals */}
      <FriendModal
        open={friendModalOpen}
        onOpenChange={setFriendModalOpen}
        friend={editingFriend}
        onSave={handleSaveFriend}
      />

      <DeleteConfirmModal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        friend={deletingFriend}
        onConfirm={handleDeleteFriend}
      />

      <UserLocationModal
        open={userLocationModalOpen}
        onOpenChange={setUserLocationModalOpen}
        currentLocation={userLocation}
        onSave={handleSaveUserLocation}
      />

      {/* Settings Modal (Mobile) */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Account</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-muted">
              {user.image && (
                <img
                  src={user.image}
                  alt={user.name}
                  className="w-12 h-12 object-cover"
                />
              )}
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">Signed in as</p>
                <p className="font-semibold text-foreground">{user.name}</p>
                {user.email && (
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                )}
              </div>
            </div>
            <Button
              onClick={() => {
                setSettingsOpen(false);
                onSignOut();
              }}
              variant="outline"
              className="w-full gap-2"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
