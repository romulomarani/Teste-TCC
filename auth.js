/**
 * PetFeeder — autenticação simulada.
 *
 * Login e cadastro usam operações independentes. Hoje elas persistem no
 * localStorage; ao conectar um backend, substitua requestLogin e
 * requestRegister por chamadas aos respectivos endpoints.
 */

function showAuthToast(message, isError = true) {
  const toast = document.getElementById('auth-toast');
  if (!toast) return;

  toast.textContent = message;
  toast.style.background = isError ? 'rgba(235,87,87,.12)' : 'rgba(39,174,96,.12)';
  toast.style.color = isError ? 'var(--color-danger)' : 'var(--color-success)';
  toast.style.borderColor = isError ? 'rgba(235,87,87,.2)' : 'rgba(39,174,96,.2)';
  toast.hidden = false;
}

function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem('pf_users') || '[]');
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem('pf_users', JSON.stringify(users));
}

function saveSession(username) {
  sessionStorage.setItem('pf_user', username);
}

function setButtonBusy(button, busy, busyLabel) {
  if (!button) return;

  if (busy) {
    button.dataset.originalHtml = button.innerHTML;
    button.textContent = busyLabel;
  } else if (button.dataset.originalHtml) {
    button.innerHTML = button.dataset.originalHtml;
  }

  button.disabled = busy;
}

/* ----------------------------------------------------------------
   REQUISIÇÃO 1: LOGIN
   Futuro backend: POST /api/login { username, password }
   ---------------------------------------------------------------- */
async function requestLogin({ username, password }) {
  const users = loadUsers();
  const isDemo = username === 'admin' && password === '1234';

  if (isDemo && !users.some(user => user.username === 'admin')) {
    users.push({
      username: 'admin',
      password: '1234',
      dogs: [
        { id: 1, name: 'Thor', weight: 8, age: 3, color: '#2f80ed' },
        { id: 2, name: 'Luna', weight: 5, age: 2, color: '#9b51e0' },
      ],
    });
    saveUsers(users);
  }

  const user = loadUsers().find(item => item.username === username && item.password === password);
  if (!user) throw new Error('Usuário ou senha incorretos.');

  return { username: user.username };
}

/* ----------------------------------------------------------------
   REQUISIÇÃO 2: CADASTRO
   Futuro backend: POST /api/cadastro { username, password, dog }
   ---------------------------------------------------------------- */
async function requestRegister({ username, password, dog }) {
  const users = loadUsers();

  if (users.some(user => user.username === username)) {
    throw new Error('Nome de usuário já cadastrado.');
  }

  const newUser = {
    username,
    password,
    dogs: [{ id: Date.now(), ...dog }],
  };

  users.push(newUser);
  saveUsers(users);

  return { username: newUser.username };
}

function initPasswordToggles() {
  document.querySelectorAll('.toggle-pass-btn').forEach(button => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.target);
      if (!input) return;

      const showPassword = input.type === 'password';
      input.type = showPassword ? 'text' : 'password';
      button.querySelector('i').className = showPassword ? 'ph ph-eye-slash' : 'ph ph-eye';
    });
  });
}

function initLogin() {
  const form = document.getElementById('login-form');
  const button = document.getElementById('btn-login');
  if (!form || !button) return;

  if (new URLSearchParams(window.location.search).get('cadastro') === 'sucesso') {
    showAuthToast('Conta criada! Agora entre com seu usuário e senha.', false);
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();

    const username = document.getElementById('login-user').value.trim();
    const password = document.getElementById('login-pass').value;

    if (!username || !password) {
      showAuthToast('Preencha usuário e senha.');
      return;
    }

    setButtonBusy(button, true, 'Entrando...');

    try {
      const session = await requestLogin({ username, password });
      saveSession(session.username);
      window.location.href = 'index.html';
    } catch (error) {
      showAuthToast(error.message || 'Não foi possível entrar.');
      setButtonBusy(button, false);
    }
  });
}

let regSelectedColor = '#2f80ed';

function validateAccountStep() {
  const username = document.getElementById('reg-user').value.trim();
  const password = document.getElementById('reg-pass').value;
  const passwordConfirmation = document.getElementById('reg-pass2').value;

  if (username.length < 3) throw new Error('Usuário deve ter ao menos 3 caracteres.');
  if (password.length < 4) throw new Error('Senha deve ter ao menos 4 caracteres.');
  if (password !== passwordConfirmation) throw new Error('As senhas não coincidem.');

  return { username, password };
}

function showRegisterStep(step) {
  const isAccountStep = step === 1;
  document.getElementById('reg-step-1').hidden = !isAccountStep;
  document.getElementById('reg-step-2').hidden = isAccountStep;
  document.querySelector('.step[data-step="1"]')?.classList.toggle('active', isAccountStep);
  document.querySelector('.step[data-step="2"]')?.classList.toggle('active', !isAccountStep);
}

function parseOptionalNumber(inputId) {
  const value = document.getElementById(inputId).value;
  return value === '' ? null : Number(value);
}

function initRegister() {
  const form = document.getElementById('register-form');
  const registerButton = document.getElementById('btn-register');
  if (!form || !registerButton) return;

  document.querySelectorAll('.avatar-color').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.avatar-color').forEach(option => {
        option.classList.remove('active');
        option.setAttribute('aria-pressed', 'false');
      });
      button.classList.add('active');
      button.setAttribute('aria-pressed', 'true');
      regSelectedColor = button.dataset.color;
    });
  });

  document.getElementById('btn-next-step').addEventListener('click', () => {
    try {
      const { username } = validateAccountStep();
      if (loadUsers().some(user => user.username === username)) {
        throw new Error('Nome de usuário já cadastrado.');
      }
      showRegisterStep(2);
    } catch (error) {
      showAuthToast(error.message);
    }
  });

  document.getElementById('btn-back-step').addEventListener('click', () => showRegisterStep(1));

  form.addEventListener('submit', async event => {
    event.preventDefault();

    let account;
    try {
      account = validateAccountStep();
    } catch (error) {
      showRegisterStep(1);
      showAuthToast(error.message);
      return;
    }

    const dogName = document.getElementById('reg-dog-name').value.trim();
    if (!dogName) {
      showAuthToast('Informe o nome do cachorro.');
      return;
    }

    setButtonBusy(registerButton, true, 'Criando...');

    try {
      await requestRegister({
        ...account,
        dog: {
          name: dogName,
          weight: parseOptionalNumber('reg-dog-weight'),
          age: parseOptionalNumber('reg-dog-age'),
          color: regSelectedColor,
        },
      });

      window.location.href = 'login.html?cadastro=sucesso';
    } catch (error) {
      showAuthToast(error.message || 'Não foi possível criar a conta.');
      setButtonBusy(registerButton, false);
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (sessionStorage.getItem('pf_user')) {
    window.location.href = 'index.html';
    return;
  }

  initPasswordToggles();

  if (document.body.dataset.authPage === 'login') initLogin();
  if (document.body.dataset.authPage === 'register') initRegister();
});
