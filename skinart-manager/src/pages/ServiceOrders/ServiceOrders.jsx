import React, { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../../services/api';
import './ServiceOrders.css';

function ServiceOrders() {
  const [orders, setOrders] = useState([]);
  const [clients, setClients] = useState([]);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const query = searchTerm ? `?ordem=${encodeURIComponent(searchTerm)}` : '';
      const data = await apiRequest(`/OrdemServico/ListaOrdemServico${query}`);
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Erro ao carregar ordens de serviço');
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    apiRequest('/Cliente').then((d) => setClients(Array.isArray(d) ? d : [])).catch(() => {});
    apiRequest('/Agendamento/tatuadores-dropdown').then((d) => setArtists(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);

    try {
      setError('');
      if (currentOrder) {
        await apiRequest('/OrdemServico/AtualizaOrdem', {
          method: 'PUT',
          body: JSON.stringify({
            ID_ORDEM_SERVICO: currentOrder.ID_ORDEM_SERVICO,
            DESCRICAO_SERVICO: formData.get('DESCRICAO_SERVICO'),
            VALOR: parseFloat(formData.get('VALOR')) || 0,
            STATUS_SERVICO: formData.get('STATUS_SERVICO'),
          }),
        });
      } else {
        await apiRequest('/OrdemServico/CriaOrdem', {
          method: 'POST',
          body: JSON.stringify({
            ID_CLIENTE: parseInt(formData.get('ID_CLIENTE'), 10),
            ID_TATUADOR: parseInt(formData.get('ID_TATUADOR'), 10),
            DESCRICAO_SERVICO: formData.get('DESCRICAO_SERVICO'),
            VALOR: parseFloat(formData.get('VALOR')) || 0,
            STATUS_SERVICO: formData.get('STATUS_SERVICO'),
          }),
        });
      }
      setShowModal(false);
      await fetchOrders();
    } catch (err) {
      setError(err.message || 'Erro ao salvar ordem de serviço');
    }
  };

  return (
    <div className="service-orders">
      <div className="page-header">
        <h2>Ordens de Serviço</h2>
        <div className="header-actions">
          <input
            type="text"
            placeholder="Buscar ordem..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <button
            className="btn-primary"
            onClick={() => {
              setCurrentOrder(null);
              setShowModal(true);
            }}
          >
            + Nova Ordem
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="orders-table-container">
        {loading ? (
          <p>Carregando ordens de serviço...</p>
        ) : (
          <table className="orders-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Cliente</th>
                <th>Tatuador</th>
                <th>Serviço</th>
                <th>Valor</th>
                <th>Status</th>
                <th>Data</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.ID_ORDEM_SERVICO}>
                  <td>#{order.ID_ORDEM_SERVICO}</td>
                  <td>{order.CLIENTE}</td>
                  <td>{order.TATUADOR}</td>
                  <td>{order.DESCRICAO_SERVICO}</td>
                  <td>R$ {Number(order.VALOR || 0).toFixed(2)}</td>
                  <td>
                    <span className={`status-badge ${(order.STATUS_SERVICO || '').toLowerCase()}`}>
                      {order.STATUS_SERVICO}
                    </span>
                  </td>
                  <td>
                    {order.DATA_CRIACAO
                      ? new Date(order.DATA_CRIACAO).toLocaleDateString('pt-BR')
                      : '-'}
                  </td>
                  <td>
                    <button
                      className="btn-edit"
                      onClick={() => {
                        setCurrentOrder(order);
                        setShowModal(true);
                      }}
                    >
                      Editar
                    </button>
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
            <h3>{currentOrder ? 'Editar Ordem de Serviço' : 'Nova Ordem de Serviço'}</h3>
            <form onSubmit={handleSave}>
              {!currentOrder && (
                <>
                  <div className="form-group">
                    <label htmlFor="ID_CLIENTE">Cliente</label>
                    <select id="ID_CLIENTE" name="ID_CLIENTE" required>
                      <option value="">Selecione um cliente</option>
                      {clients.map((c) => (
                        <option key={c.Id} value={c.Id}>
                          {c.NomeCompleto}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="ID_TATUADOR">Tatuador</label>
                    <select id="ID_TATUADOR" name="ID_TATUADOR" required>
                      <option value="">Selecione um tatuador</option>
                      {artists.map((a) => (
                        <option key={a.Id} value={a.Id}>
                          {a.Nome}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              <div className="form-group">
                <label htmlFor="DESCRICAO_SERVICO">Descrição do Serviço</label>
                <input
                  type="text"
                  id="DESCRICAO_SERVICO"
                  name="DESCRICAO_SERVICO"
                  defaultValue={currentOrder?.DESCRICAO_SERVICO || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="VALOR">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  id="VALOR"
                  name="VALOR"
                  defaultValue={currentOrder?.VALOR ?? 0}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="STATUS_SERVICO">Status</label>
                <select
                  id="STATUS_SERVICO"
                  name="STATUS_SERVICO"
                  defaultValue={currentOrder?.STATUS_SERVICO || 'Pendente'}
                  required
                >
                  <option value="Pendente">Pendente</option>
                  <option value="Parcial">Parcial</option>
                  <option value="Pago">Pago</option>
                  <option value="Cancelado">Cancelado</option>
                </select>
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

export default ServiceOrders;
