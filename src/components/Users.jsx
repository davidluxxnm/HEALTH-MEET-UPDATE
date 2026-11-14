
import React, { useEffect, useState } from 'react';
import axios from 'axios';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');

      const response = await axios.get('/api/users', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setUsers(response.data);
    } catch (err) {
      setError('Unable to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const deleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');

      await axios.delete(`/api/users/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setUsers(prev => prev.filter(user => user._id !== id));

    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete user.');
    }
  };

  if (loading) {
    return <div className="p-8">Loading users...</div>;
  }

  return (
    <div className="p-6 md:p-10 min-h-screen bg-gray-50">

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Users Management
        </h1>
        <p className="text-gray-500 mt-2">
          Manage all registered HEALTH MEET users.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">

        <div className="bg-white p-6 rounded-xl shadow-sm">
          <p className="text-gray-500">Total Users</p>
          <h2 className="text-3xl font-bold mt-2">
            {users.length}
          </h2>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm">
          <p className="text-gray-500">Administrators</p>
          <h2 className="text-3xl font-bold mt-2">
            {users.filter(user => user.role === 'admin').length}
          </h2>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm">
          <p className="text-gray-500">Regular Users</p>
          <h2 className="text-3xl font-bold mt-2">
            {users.filter(user => user.role !== 'admin').length}
          </h2>
        </div>

      </div>

      {error && (
        <p className="text-red-600 mb-4">{error}</p>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">

        <table className="w-full text-left">

          <thead className="bg-gray-100">
            <tr>
              <th className="p-4">User</th>
              <th className="p-4">Email</th>
              <th className="p-4">Role</th>
              <th className="p-4">Password</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody>
            {users.map(user => (
              <tr key={user._id} className="border-b hover:bg-gray-50">

                <td className="p-4 font-medium">
                  {user.name}
                </td>

                <td className="p-4 text-gray-600">
                  {user.email}
                </td>

                <td className="p-4">
                  <span className="px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-700">
                    {user.role}
                  </span>
                </td>

                <td className="p-4 text-gray-500">
                  •••••••• (Hashed)
                </td>

                <td className="p-4">
                  <button
                    onClick={() => deleteUser(user._id)}
                    className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg"
                  >
                    Delete
                  </button>
                </td>

              </tr>
            ))}

            {users.length === 0 && (
              <tr>
                <td colSpan="5" className="p-6 text-center text-gray-500">
                  No registered users found.
                </td>
              </tr>
            )}

          </tbody>

        </table>
      </div>

    </div>
  );
};

export default Users;
