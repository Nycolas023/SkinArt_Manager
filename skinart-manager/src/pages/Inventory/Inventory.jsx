import React, { useState, useEffect, useCallback } from 'react';
import { FiEdit, FiTrash2, FiX, FiSave } from 'react-icons/fi';
import { apiRequest } from '../../services/api';
import './Inventory.css';

function Inventory() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [currentItem, setCurrentItem] = useState(null);

  const fetchInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiRequest('/Estoque');
      setInventory(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Erro ao carregar estoque');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const categories = ['Todos', ...new Set(inventory.map((item) => item.Categoria).filter(Boolean))];

  const filteredInventory = inventory.filter((item) => {
    const matchesCategory = selectedCategory === 'Todos' || item.Categoria === selectedCategory;
    const matchesSearch = (item.NomeItem || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este item?')) return;
    try {
      setError('');
      await apiRequest(`/Estoque/${id}`, { method: 'DELETE' });
      await fetchInventory();
    } catch (err) {
      setError(err.message || 'Erro ao excluir item');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const usoVal = formData.get('UsoPorSessao');

    const payload = {
      Categoria: formData.get('Categoria'),
      NomeItem: formData.get('NomeItem'),
      Quantidade: parseInt(formData.get('Quantidade'), 10) || 0,
      Unidade: formData.get('Unidade'),
      UsoPorSessao: usoVal !== '' && usoVal !== null ? parseFloat(usoVal) : null,
      EstoqueMinimo: parseInt(formData.get('EstoqueMinimo'), 10) || 0,
    };

    try {
      setError('');
      if (currentItem) {
        await apiRequest(`/Estoque/${currentItem.Id}`, {
          method: 'PUT',
          body: JSON.stringify({ Id: currentItem.Id, ...payload }),
        });
      } else {
        await apiRequest('/Estoque', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setShowModal(false);
      await fetchInventory();
    } catch (err) {
      setError(err.message || 'Erro ao salvar item');
    }
  };

  return (
    <div className="inventory-container">
      <div className="inventory-header">
        <h2>Controle de Estoque</h2>
        <div className="inventory-actions">
          <input
            type="text"
            placeholder="Buscar item..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="category-filter"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <button
            className="btn-primary"
            onClick={() => {
              setCurrentItem(null);
              setShowModal(true);
            }}
          >
            + Novo Item
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="inventory-table-container">
        {loading ? (
          <p>Carregando estoque...</p>
        ) : (
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Categoria</th>
                <th>Item</th>
                <th>Quantidade</th>
                <th>Unidade</th>
                <th>Estoque Mínimo</th>
                <th>Sessões Restantes</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredInventory.map((item) => {
                const isLow = item.Quantidade < item.EstoqueMinimo;
                return (
                  <tr key={item.Id} className={isLow ? 'low-stock' : ''}>
                    <td>{item.Categoria}</td>
                    <td>{item.NomeItem}</td>
                    <td>{item.Quantidade}</td>
                    <td>{item.Unidade}</td>
                    <td>{item.EstoqueMinimo}</td>
                    <td>{item.SessoesRestantes !== null && item.SessoesRestantes !== undefined ? item.SessoesRestantes : '-'}</td>
                    <td>
                      <span className={`status-badge ${isLow ? 'warning' : 'ok'}`}>
                        {item.Status || (isLow ? 'Abaixo do Mínimo' : 'OK')}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn-icon edit"
                        onClick={() => {
                          setCurrentItem(item);
                          setShowModal(true);
                        }}
                        title="Editar"
                      >
                        <FiEdit />
                      </button>
                      <button
                        className="btn-icon delete"
                        onClick={() => handleDelete(item.Id)}
                        title="Excluir"
                      >
                        <FiTrash2 />
                      </button>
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
            <div className="modal-header">
              <h3>{currentItem ? 'Editar Item' : 'Novo Item'}</h3>
              <button className="btn-close" onClick={() => setShowModal(false)}>
                <FiX />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label htmlFor="Categoria">Categoria</label>
                <input
                  type="text"
                  id="Categoria"
                  name="Categoria"
                  defaultValue={currentItem?.Categoria || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="NomeItem">Nome do Item</label>
                <input
                  type="text"
                  id="NomeItem"
                  name="NomeItem"
                  defaultValue={currentItem?.NomeItem || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="Quantidade">Quantidade</label>
                <input
                  type="number"
                  id="Quantidade"
                  name="Quantidade"
                  defaultValue={currentItem?.Quantidade ?? 0}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="Unidade">Unidade</label>
                <input
                  type="text"
                  id="Unidade"
                  name="Unidade"
                  defaultValue={currentItem?.Unidade || 'un'}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="UsoPorSessao">Uso por Sessão</label>
                <input
                  type="number"
                  step="0.01"
                  id="UsoPorSessao"
                  name="UsoPorSessao"
                  defaultValue={currentItem?.UsoPorSessao ?? ''}
                />
              </div>
              <div className="form-group">
                <label htmlFor="EstoqueMinimo">Estoque Mínimo</label>
                <input
                  type="number"
                  id="EstoqueMinimo"
                  name="EstoqueMinimo"
                  defaultValue={currentItem?.EstoqueMinimo ?? 0}
                  required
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
                  <FiSave /> Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inventory;
