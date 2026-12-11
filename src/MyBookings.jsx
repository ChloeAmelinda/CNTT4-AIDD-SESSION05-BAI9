import {useEffect, useState} from 'react';

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const weekday = WEEKDAYS[date.getDay()];
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${weekday}, ${dd}/${mm}`;
}

export default function MyBookings({onBookRoom}) {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [roomsError, setRoomsError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editError, setEditError] = useState('');
  const [changingRoomId, setChangingRoomId] = useState(null);
  const [savingRoomId, setSavingRoomId] = useState(null);
  const [targetRoomId, setTargetRoomId] = useState('');
  const [roomError, setRoomError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/bookings?owner=Nam')
      .then((response) => {
        if (!response.ok) throw new Error('Không tải được danh sách lịch');
        return response.json();
      })
      .then((data) => {
        if (active) {
          setBookings(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setLoading(false);
        }
      });
    fetch('/api/rooms')
      .then((response) => {
        if (!response.ok) throw new Error('Không tải được danh sách phòng');
        return response.json();
      })
      .then((data) => {
        if (active) {
          setRooms(data);
        }
      })
      .catch((err) => {
        if (active) {
          setRoomsError(err.message);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const cancelBooking = async (id) => {
    setCancellingId(id);
    setError('');
    try {
      const response = await fetch(`/api/bookings/${id}/cancel`, {method: 'PATCH'});
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'Không thể hủy lịch');
      }
      setBookings((prev) => prev.filter((item) => item.id !== id));
      setConfirmingId(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  const startEditing = (booking) => {
    setConfirmingId(null);
    setChangingRoomId(null);
    setRoomError('');
    setEditingId(booking.id);
    setEditStartTime(booking.startTime);
    setEditEndTime(booking.endTime);
    setEditError('');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditError('');
  };

  const startChangingRoom = (booking) => {
    setConfirmingId(null);
    setEditingId(null);
    setEditError('');
    const firstAlternative = rooms.find((room) => room.id !== booking.roomId);
    setChangingRoomId(booking.id);
    setTargetRoomId(firstAlternative ? String(firstAlternative.id) : '');
    setRoomError('');
  };

  const cancelChangingRoom = () => {
    setChangingRoomId(null);
    setTargetRoomId('');
    setRoomError('');
  };

  const saveRoomChange = async (event, booking) => {
    event.preventDefault();
    setRoomError('');
    if (!targetRoomId || Number(targetRoomId) === booking.roomId) {
      setRoomError('Vui lòng chọn một phòng khác phòng hiện tại.');
      return;
    }
    setSavingRoomId(booking.id);
    try {
      const response = await fetch(`/api/bookings/${booking.id}/room`, {
        method: 'PATCH',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({roomId: Number(targetRoomId)}),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || 'Không thể đổi phòng');
      }
      setBookings((prev) =>
        prev
          .map((item) => (item.id === booking.id ? result.booking : item))
          .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
      );
      cancelChangingRoom();
    } catch (err) {
      setRoomError(err.message);
    } finally {
      setSavingRoomId(null);
    }
  };

  const saveTimeChange = async (event, id) => {
    event.preventDefault();
    if (!editStartTime || !editEndTime) {
      setEditError('Vui lòng chọn đầy đủ giờ bắt đầu và giờ kết thúc.');
      return;
    }
    if (editEndTime <= editStartTime) {
      setEditError('Giờ kết thúc phải sau giờ bắt đầu.');
      return;
    }
    setSavingId(id);
    setEditError('');
    try {
      const response = await fetch(`/api/bookings/${id}/reschedule`, {
        method: 'PATCH',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({startTime: editStartTime, endTime: editEndTime}),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || 'Không thể đổi giờ');
      }
      setBookings((prev) =>
        prev
          .map((item) => (item.id === id ? result.booking : item))
          .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
      );
      setEditingId(null);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return <p className="status-text">Đang tải lịch đặt phòng...</p>;
  }

  return (
    <section className="my-bookings">
      {error && <p className="error-text">{error}</p>}
      {bookings.length === 0 ? (
        <div className="empty-state">
          <p>Bạn chưa có lịch đặt phòng nào.</p>
          <button type="button" className="btn-primary" onClick={onBookRoom}>
            Đặt phòng
          </button>
        </div>
      ) : (
        <div className="booking-list">
          {bookings.map((booking) => {
            const isEditing = editingId === booking.id;
            const isChangingRoom = changingRoomId === booking.id;
            const isConfirming = confirmingId === booking.id;
            const availableRooms = rooms.filter((room) => room.id !== booking.roomId);

            return (
              <article key={booking.id} className="booking-card">
                <div className="booking-card-main">
                  <div className="booking-info">
                    <h2 className="booking-title">{booking.title}</h2>
                    <p className="booking-room">{booking.roomName}</p>
                    <p className="booking-time">
                      {formatDate(booking.date)} · {booking.startTime}–{booking.endTime}
                    </p>
                  </div>
                  <div className="booking-actions">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={cancellingId === booking.id}
                          onClick={() => cancelBooking(booking.id)}
                        >
                          Chắc chắn hủy
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={cancellingId === booking.id}
                          onClick={() => setConfirmingId(null)}
                        >
                          Giữ lại
                        </button>
                      </>
                    ) : (
                      !isEditing &&
                      !isChangingRoom && (
                        <>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => startChangingRoom(booking)}
                          >
                            Đổi phòng
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => startEditing(booking)}
                          >
                            Đổi giờ
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => {
                              setEditingId(null);
                              setEditError('');
                              setChangingRoomId(null);
                              setRoomError('');
                              setConfirmingId(booking.id);
                            }}
                          >
                            Hủy lịch
                          </button>
                        </>
                      )
                    )}
                  </div>
                </div>
                {isChangingRoom && (
                  <form className="booking-edit-form" onSubmit={(event) => saveRoomChange(event, booking)}>
                    <p className="booking-room-context">
                      Giữ nguyên giờ: {formatDate(booking.date)} · {booking.startTime}–{booking.endTime} · Phòng hiện tại:{' '}
                      {booking.roomName}
                    </p>
                    {roomsError ? (
                      <p className="booking-edit-error">{roomsError}</p>
                    ) : availableRooms.length === 0 ? (
                      <p className="booking-edit-error">Không có phòng khác để chuyển.</p>
                    ) : (
                      <div className="booking-edit-fields">
                        <label>
                          Chuyển sang phòng
                          <select
                            value={targetRoomId}
                            disabled={savingRoomId === booking.id}
                            onChange={(event) => {
                              setTargetRoomId(event.target.value);
                              setRoomError('');
                            }}
                          >
                            {availableRooms.map((room) => (
                              <option key={room.id} value={room.id}>
                                {room.name} ({room.capacity} người)
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    )}
                    {roomError && <p className="booking-edit-error">{roomError}</p>}
                    <div className="booking-edit-actions">
                      <button
                        type="submit"
                        className="btn-primary"
                        disabled={savingRoomId === booking.id || Boolean(roomsError) || availableRooms.length === 0}
                      >
                        Lưu phòng
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={savingRoomId === booking.id}
                        onClick={cancelChangingRoom}
                      >
                        Đóng
                      </button>
                    </div>
                  </form>
                )}
                {isEditing && (
                  <form className="booking-edit-form" onSubmit={(event) => saveTimeChange(event, booking.id)}>
                    <div className="booking-edit-fields">
                      <label>
                        Từ
                        <input
                          type="time"
                          value={editStartTime}
                          onChange={(event) => setEditStartTime(event.target.value)}
                        />
                      </label>
                      <label>
                        Đến
                        <input
                          type="time"
                          value={editEndTime}
                          onChange={(event) => setEditEndTime(event.target.value)}
                        />
                      </label>
                    </div>
                    {editError && <p className="booking-edit-error">{editError}</p>}
                    <div className="booking-edit-actions">
                      <button type="submit" className="btn-primary" disabled={savingId === booking.id}>
                        Lưu giờ
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={savingId === booking.id}
                        onClick={cancelEditing}
                      >
                        Đóng
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
