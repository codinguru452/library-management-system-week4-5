import api from "./api";

// POST /auth/login -> { access_token, token_type, expires_in, user: { id, name, email, role } }
export async function loginRequest({ email, password }) {
  const response = await api.post("/auth/login", { email, password });
  return response.data;
}

// POST /auth/register -> { message, user }   (no token: the user must log in afterwards)
export async function registerRequest({ name, email, password }) {
  const response = await api.post("/auth/register", { name, email, password });
  return response.data;
}
