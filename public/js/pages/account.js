import { api } from '../api.js';
import { button, dateTime, el, field, input, muted, openDialog, toast } from '../ui.js';

export const account = {
  title: 'Account',
  subtitle: 'Your admin login.',
  async load() {
    const user = await api('auth/me');
    const password = (name, autocomplete, extra = {}) => input(name, { type: 'password', autocomplete, ...extra });
    const change = () => openDialog('Change password', [
      field('Current password', password('old_password', 'current-password')),
      field('New password', password('new_password', 'new-password', { minLength: 10 }), 'At least 10 characters.'),
      field('Repeat new password', password('repeat', 'new-password')),
    ], 'Change password', async (form) => {
      if (form.get('new_password') !== form.get('repeat')) throw new Error('The new passwords do not match');
      await api('auth/change-password', 'POST', { old_password: form.get('old_password'), new_password: form.get('new_password') });
      toast('Password changed. Other devices are signed out.');
    });
    return {
      content: [el('div', { className: 'card panel narrow' },
        el('div', {}, muted('Email'), el('h2', { textContent: user.email })),
        el('div', {}, muted('Account created'), el('p', { textContent: dateTime(`${user.created_at.replace(' ', 'T')}Z`) })),
        button('Change password', change, 'primary'))],
    };
  },
};
