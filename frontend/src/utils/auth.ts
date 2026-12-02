
const API_URL = "http://localhost:5000";

export interface User {
  id: number;
  name: string;
  email: string;
}

export const getToken = (): string | null => {
  return localStorage.getItem("sweety_token");
};

export const getUser = (): User | null => {
  const user = localStorage.getItem("sweety_user");

  if (!user) return null;

  try {
    return JSON.parse(user) as User;
  } catch {
    return null;
  }
};

export const saveAuth = (token: string, user: User) => {
  localStorage.setItem("sweety_token", token);
  localStorage.setItem("sweety_user", JSON.stringify(user));
};

export const logout = () => {
  localStorage.removeItem("sweety_token");
  localStorage.removeItem("sweety_user");
};

export const apiRequest = async (
  endpoint: string,
  options: RequestInit = {}
) => {
  const token = getToken();

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};
