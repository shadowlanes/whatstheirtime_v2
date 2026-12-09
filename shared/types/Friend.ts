export interface Friend {
  id: string;
  name: string;
  city: string;
  country: string;
  timezone: string;
  lat: number;
  lng: number;
  order: number;
  userId: string;
  email?: string | null;
  avatar_url?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateFriendInput {
  name: string;
  city: string;
  country: string;
  timezone: string;
  lat: number;
  lng: number;
  email?: string | null;
}

export interface UpdateFriendInput {
  name?: string;
  city?: string;
  country?: string;
  timezone?: string;
  lat?: number;
  lng?: number;
  order?: number;
  email?: string | null;
}

export interface ReorderFriendsInput {
  friendIds: string[];
}
