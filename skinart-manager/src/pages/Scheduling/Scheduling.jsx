import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { apiRequest } from '../../services/api';
import './Scheduling.css';

const localizer = momentLocalizer(moment);
moment.locale('pt-BR');

function Scheduling() {
  const [events, setEvents] = useState([]);
  const [clients, setClients] = useState([]);
  const [artists, setArtists] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const fetchSchedulingData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [agendamentos, clientesData, tatuadoresData, statusData] = await Promise.all([
        apiRequest('/Agendamento'),
        apiRequest('/Cliente').catch(() => []),
        apiRequest('/Agendamento/tatuadores-dropdown').catch(() => []),
        apiRequest('/Agendamento/status-dropdown').catch(() => []),
      ]);

      const mappedEvents = (Array.isArray(agendamentos) ? agendamentos : []).map((a) => ({
        id: a.Id,
        title: `${a.NomeCliente} - ${a.TipoTatuagem}`,
        start: new Date(a.DataHoraInicio),
        end: new Date(a.DataHoraFim),
        raw: a,
      }));

      setEvents(mappedEvents);
      setClients(Array.isArray(clientesData) ? clientesData : []);
      setArtists(Array.isArray(tatuadoresData) ? tatuadoresData : []);
      setStatuses(Array.isArray(statusData) ? statusData : []);
    } catch (err) {
      setError(err.message || 'Erro ao carregar agendamentos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchedulingData();
  }, [fetchSchedulingData]);

  const handleSave = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);

    const payload = {
      IdCliente: parseInt(formData.get('IdCliente'), 10),
      IdTatuador: parseInt(formData.get('IdTatuador'), 10),
      DataHoraInicio: formData.get('DataHoraInicio'),
      DataHoraFim: formData.get('DataHoraFim'),
      IdStatus: parseInt(formData.get('IdStatus'), 10) || 1,
      TipoTatuagem: formData.get('TipoTatuagem'),
      Valor: parseFloat(formData.get('Valor')) || 0,
      Observacoes: formData.get('Observacoes') || null,
    };

    try {
      setError('');
      if (selectedEvent?.id) {
        await apiRequest(`/Agendamento/${selectedEvent.id}`, {
          method: 'PUT',
          body: JSON.stringify({ Id: selectedEvent.id, ...payload }),
        });
      } else {
        await apiRequest('/Agendamento', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setShowModal(false);
      await fetchSchedulingData();
    } catch (err) {
      setError(err.message || 'Erro ao salvar agendamento');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja cancelar este agendamento?')) return;
    try {
      setError('');
      await apiRequest(`/Agendamento/${id}`, { method: 'DELETE' });
      setShowModal(false);
      await fetchSchedulingData();
    } catch (err) {
      setError(err.message || 'Erro ao cancelar agendamento');
    }
  };

  const formatForInput = (dateVal) => {
    if (!dateVal) return '';
    const d = new Date(dateVal);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  return (
    <div className="scheduling-container">
      <div className="scheduling-header">
        <h2>Agendamentos</h2>
        <button
          className="btn-primary"
          onClick={() => {
            setSelectedEvent(null);
            setShowModal(true);
          }}
        >
          + Novo Agendamento
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <p>Carregando agenda...</p>
      ) : (
        <div className="calendar-wrapper" style={{ height: '75vh' }}>
          <Calendar
            localizer={localizer}
            events={events}
            startAccessor="start"
            endAccessor="end"
            style={{ height: '100%' }}
            onSelectEvent={(event) => {
              setSelectedEvent(event);
              setShowModal(true);
            }}
            messages={{
              next: 'Próximo',
              previous: 'Anterior',
              today: 'Hoje',
              month: 'Mês',
              week: 'Semana',
              day: 'Dia',
              agenda: 'Agenda',
            }}
          />
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>{selectedEvent ? 'Editar Agendamento' : 'Novo Agendamento'}</h3>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label htmlFor="IdCliente">Cliente</label>
                <select
                  id="IdCliente"
                  name="IdCliente"
                  defaultValue={selectedEvent?.raw?.IdCliente || ''}
                  required
                >
                  <option value="">Selecione um cliente</option>
                  {clients.map((c) => (
                    <option key={c.Id} value={c.Id}>
                      {c.NomeCompleto}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="IdTatuador">Tatuador</label>
                <select
                  id="IdTatuador"
                  name="IdTatuador"
                  defaultValue={selectedEvent?.raw?.IdTatuador || ''}
                  required
                >
                  <option value="">Selecione um tatuador</option>
                  {artists.map((a) => (
                    <option key={a.Id} value={a.Id}>
                      {a.Nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="TipoTatuagem">Tipo de Tatuagem</label>
                <input
                  type="text"
                  id="TipoTatuagem"
                  name="TipoTatuagem"
                  defaultValue={selectedEvent?.raw?.TipoTatuagem || ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="DataHoraInicio">Início</label>
                <input
                  type="datetime-local"
                  id="DataHoraInicio"
                  name="DataHoraInicio"
                  defaultValue={formatForInput(selectedEvent?.start)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="DataHoraFim">Fim</label>
                <input
                  type="datetime-local"
                  id="DataHoraFim"
                  name="DataHoraFim"
                  defaultValue={formatForInput(selectedEvent?.end)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="Valor">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  id="Valor"
                  name="Valor"
                  defaultValue={selectedEvent?.raw?.Valor ?? ''}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="IdStatus">Status</label>
                <select
                  id="IdStatus"
                  name="IdStatus"
                  defaultValue={selectedEvent?.raw?.IdStatus || (statuses[0]?.Id ?? 1)}
                  required
                >
                  {statuses.length > 0 ? (
                    statuses.map((s) => (
                      <option key={s.Id} value={s.Id}>
                        {s.Nome}
                      </option>
                    ))
                  ) : (
                    <option value={1}>Confirmado</option>
                  )}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="Observacoes">Observações</label>
                <textarea
                  id="Observacoes"
                  name="Observacoes"
                  defaultValue={selectedEvent?.raw?.Observacoes || ''}
                />
              </div>
              <div className="modal-actions">
                {selectedEvent && (
                  <button
                    type="button"
                    className="btn-delete"
                    onClick={() => handleDelete(selectedEvent.id)}
                  >
                    Excluir
                  </button>
                )}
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

export default Scheduling;
