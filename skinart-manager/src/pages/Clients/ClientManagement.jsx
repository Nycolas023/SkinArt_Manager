import React, { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../../services/api';
import './ClientManagement.css';

function ClientManagement({ userRole }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [currentClient, setCurrentClient] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchClients = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const query = searchTerm ? `?searchTerm=${encodeURIComponent(searchTerm)}` : '';
      const data = await apiRequest(`/Cliente${query}`);
      setClients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Erro ao carregar clientes');
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const handleEdit = (client) => {
    setCurrentClient(client);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este cliente?')) return;
    try {
      setError('');
      await apiRequest(`/Cliente/${id}`, { method: 'DELETE' });
      await fetchClients();
    } catch (err) {
      setError(err.message || 'Erro ao excluir cliente');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const dataNasc = formData.get('DataNascimento');

    const payload = {
      NomeCompleto: formData.get('NomeCompleto'),
      Email: formData.get('Email'),
      Telefone: formData.get('Telefone'),
      DataNascimento: dataNasc || null,
      Observacoes: formData.get('Observacoes') || null,
    };

    try {
      setError('');
      if (currentClient) {
        await apiRequest(`/Cliente/${currentClient.Id}`, {
          method: 'PUT',
          body: JSON.stringify({ Id: currentClient.Id, ...payload }),
        });
      } else {
        await apiRequest('/Cliente', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setShowModal(false);
      await fetchClients();
    } catch (err) {
      setError(err.message || 'Erro ao salvar cliente');
    }
  };

  return (
    <div className="client-management">
      <div className="page-header">
        <h2>Gerenciamento de Clientes</h2>
        <div className="header-actions">
          <input
            type="text"
            placeholder="Buscar cliente..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <button
            className="btn-primary"
            onClick={() => {
              setCurrentClient(null);
              setShowModal(true);
            }}
          >
            + Novo Cliente
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="clients-table-container">
        {loading ? (
          <p>Carregando clientes...</p>
        ) : (
          <table className="clients-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Telefone</th>
                <th>Data Nasc.</th>
                <th>Observações</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.Id}>
                  <td>{client.NomeCompleto}</td>
                  <td>{client.Email}</td>
                  <td>{client.Telefone}</td>
                  <td>
                    {client.DataNascimento
                      ? new Date(client.DataNascimento).toLocaleDateString('pt-BR')
                      : '-'}
                  </td>
                  <td>{client.Observacoes || '-'}</td>
                  <td>
                    <button className="btn-edit" onClick={() => handleEdit(client)}>
                      Editar
                    </button>
                    {userRole === 'admin' && (
                      <button className="btn-delete" onClick={() => handleDelete(client.Id)}>
                        Excluir
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>{currentClient ? 'Editar Cliente' : 'Novo Cliente'}</h3>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label htmlFor="NomeCompleto">Nome Completo</label>
                <input
                  type="text"
                  id="NomeCompleto"
                  name="NomeCompleto"
                  defaultValue={currentClient?.NomeCompleto || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="Email">E-mail</label>
                <input
                  type="email"
                  id="Email"
                  name="Email"
                  defaultValue={currentClient?.Email || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="Telefone">Telefone</label>
                <input
                  type="text"
                  id="Telefone"
                  name="Telefone"
                  defaultValue={currentClient?.Telefone || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="DataNascimento">Data de Nascimento</label>
                <input
                  type="date"
                  id="DataNascimento"
                  name="DataNascimento"
                  defaultValue={
                    currentClient?.DataNascimento
                      ? currentClient.DataNascimento.split('T')[0]
                      : ''
                  }
                />
              </div>
              <div className="form-group">
                <label htmlFor="Observacoes">Observações</label>
                <textarea
                  id="Observacoes"
                  name="Observacoes"
                  defaultValue={currentClient?.Observacoes || ''}
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setShowModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-save">
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClientManagement;
