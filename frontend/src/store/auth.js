import { create } from 'zustand';

const useAuth = create((set) => ({
  user:  JSON.parse(localStorage.getItem('esic_user') || 'null'),
  token: localStorage.getItem('esic_token') || null,

  login: (user, token) => {
    localStorage.setItem('esic_token', token);
    localStorage.setItem('esic_user', JSON.stringify(user));
    set({ user, token });
  },

  logout: () => {
    localStorage.removeItem('esic_token');
    localStorage.removeItem('esic_user');
    set({ user: null, token: null });
  },
}));

export default useAuth;
