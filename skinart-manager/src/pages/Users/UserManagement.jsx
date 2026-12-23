import React, { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../../services/api';
import './UserManagement.css';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiRequest('/Usuario/RetornaTodosUsuarios');
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = users.filter((user) => {
    const fullName = `${user.NOME_USUARIO || ''} ${user.SOBRENOME_USUARIO || ''}`.toLowerCase();
    const login = (user.LOGIN_USUARIO || '').toLowerCase();
    const term = searchTerm.toLowerCase();
    return fullName.includes(term) || login.includes(term);
  });

  const handleSaveUser = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);

    const payload = {
      NOME_USUARIO: formData.get('NOME_USUARIO'),
      SOBRENOME_USUARIO: formData.get('SOBRENOME_USUARIO'),
      DATA_NASC_USUARIO: formData.get('DATA_NASC_USUARIO') || new Date().toISOString(),
      CPF_USUARIO: formData.get('CPF_USUARIO'),
      RG_USUARIO: formData.get('RG_USUARIO'),
      LOGIN_USUARIO: formData.get('LOGIN_USUARIO'),
      SENHA_USUARIO: formData.get('SENHA_USUARIO'),
    };

    try {
      setError('');
      if (currentUser) {
        await apiRequest('/Usuario/EditarUsuario', {
          method: 'PUT',
          body: JSON.stringify({
            ID_USUARIO: currentUser.ID_USUARIO,
            ...payload,
          }),
        });
      } else {
        await apiRequest('/Usuario/CriaUsuario', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setShowModal(false);
      await fetchUsers();
    } catch (err) {
      setError(err.message || 'Erro ao salvar usuário');
    }
  };

  const handleToggleStatus = async (user) => {
    const isAtivo = (user.STATUS_USUARIO || '').toLowerCase() === 'ativo';
    const endpoint = isAtivo
      ? `/Usuario/SairUsuario?idUsuario=${user.ID_USUARIO}`
      : `/Usuario/AtualizaUsuarioAtivo?idUsuario=${user.ID_USUARIO}`;
    try {
      setError('');
      await apiRequest(endpoint, { method: 'PUT' });
      await fetchUsers();
    } catch (err) {
      setError(err.message || 'Erro ao atualizar status');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Tem certeza que deseja remover este usuário?')) return;
    try {
      setError('');
      await apiRequest(`/Usuario/DeletaUsuario?idUsuario=${userId}`, {
        method: 'DELETE',
      });
      await fetchUsers();
    } catch (err) {
      setError(err.message || 'Erro ao remover usuário');
    }
  };

  return (
    <div className="user-management-container">
      <div className="user-management-header">
        <h2>Gerenciamento de Usuários</h2>
        <div className="controls">
          <input
            type="text"
            placeholder="Buscar usuários..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <button
            className="add-user-button"
            onClick={() => {
              setCurrentUser(null);
              setShowModal(true);
            }}
          >
            + Novo Usuário
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="user-table-container">
        {loading ? (
          <p>Carregando usuários...</p>
        ) : (
          <table className="user-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Login</th>
                <th>CPF</th>
                <th>Status</th>
                <th>Último Login</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => {
                const isAtivo = (user.STATUS_USUARIO || '').toLowerCase() === 'ativo';
                return (
                  <tr key={user.ID_USUARIO}>
                    <td>{`${user.NOME_USUARIO || ''} ${user.SOBRENOME_USUARIO || ''}`.trim()}</td>
                    <td>{user.LOGIN_USUARIO}</td>
                    <td>{user.CPF_USUARIO}</td>
                    <td>
                      <span
                        className={`status-badge ${isAtivo ? 'active' : 'inactive'}`}
                        style={{ cursor: 'pointer' }}
                        onClick={() => handleToggleStatus(user)}
                        title="Clique para alternar status"
                      >
                        {user.STATUS_USUARIO || 'Inativo'}
                      </span>
                    </td>
                    <td>
                      {user.ULTIMO_LOGIN
                        ? new Date(user.ULTIMO_LOGIN).toLocaleDateString('pt-BR')
                        : '-'}
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="edit-button"
                          onClick={() => {
                            setCurrentUser(user);
                            setShowModal(true);
                          }}
                        >
                          Editar
                        </button>
                        <button
                          className="delete-button"
                          onClick={() => handleDeleteUser(user.ID_USUARIO)}
                        >
                          Remover
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>{currentUser ? 'Editar Usuário' : 'Novo Usuário'}</h3>
            <form onSubmit={handleSaveUser}>
              <div className="form-group">
                <label htmlFor="NOME_USUARIO">Nome</label>
                <input
                  type="text"
                  id="NOME_USUARIO"
                  name="NOME_USUARIO"
                  defaultValue={currentUser?.NOME_USUARIO || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="SOBRENOME_USUARIO">Sobrenome</label>
                <input
                  type="text"
                  id="SOBRENOME_USUARIO"
                  name="SOBRENOME_USUARIO"
                  defaultValue={currentUser?.SOBRENOME_USUARIO || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="DATA_NASC_USUARIO">Data de Nascimento</label>
                <input
                  type="date"
                  id="DATA_NASC_USUARIO"
                  name="DATA_NASC_USUARIO"
                  defaultValue={
                    currentUser?.DATA_NASC_USUARIO
                      ? currentUser.DATA_NASC_USUARIO.split('T')[0]
                      : ''
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="CPF_USUARIO">CPF</label>
                <input
                  type="text"
                  id="CPF_USUARIO"
                  name="CPF_USUARIO"
                  defaultValue={currentUser?.CPF_USUARIO || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="RG_USUARIO">RG</label>
                <input
                  type="text"
                  id="RG_USUARIO"
                  name="RG_USUARIO"
                  defaultValue={currentUser?.RG_USUARIO || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="LOGIN_USUARIO">Login</label>
                <input
                  type="text"
                  id="LOGIN_USUARIO"
                  name="LOGIN_USUARIO"
                  defaultValue={currentUser?.LOGIN_USUARIO || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="SENHA_USUARIO">Senha</label>
                <input
                  type="password"
                  id="SENHA_USUARIO"
                  name="SENHA_USUARIO"
                  defaultValue={currentUser?.SENHA_USUARIO || ''}
                  required
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="save-button">
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
