const API_URL = 'http://127.0.0.1:3001/api';

const getHeaders = () => ({
  'Content-Type': 'application/json',
  'x-user-id': localStorage.getItem('dj_session') || '',
});

export const db = {
  get: async (collection: string): Promise<any[]> => {
    try {
      const res = await fetch(`${API_URL}/${collection}`, {
        headers: getHeaders(),
      });
      return await res.json();
    } catch (err) {
      console.error(`Error fetching ${collection}:`, err);
      return [];
    }
  },
  
  insert: async (collection: string, item: any): Promise<any> => {
    try {
      const res = await fetch(`${API_URL}/${collection}`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(item),
      });
      return await res.json();
    } catch (err) {
      console.error(`Error inserting into ${collection}:`, err);
      return item;
    }
  },

  update: async (collection: string, id: string, item: any): Promise<any> => {
    try {
      const res = await fetch(`${API_URL}/${collection}/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(item),
      });
      return await res.json();
    } catch (err) {
      console.error(`Error updating ${collection}:`, err);
      return item;
    }
  },


  delete: async (collection: string, id: string): Promise<void> => {
    try {
      await fetch(`${API_URL}/${collection}/${id}`, { 
        method: 'DELETE',
        headers: getHeaders(),
      });
    } catch (err) {
      console.error(`Error deleting from ${collection}:`, err);
    }
  },

  findBy: async (collection: string, predicate: (item: any) => boolean): Promise<any> => {
    const items = await db.get(collection);
    return items.find(predicate);
  },

  generate2FA: async (userId: string, email: string): Promise<any> => {
    const res = await fetch(`http://127.0.0.1:3001/api/2fa/generate`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ userId, email }),
    });
    return await res.json();
  },

  verify2FA: async (userId: string, secret: string, token: string): Promise<any> => {
    const res = await fetch(`http://127.0.0.1:3001/api/2fa/verify`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ userId, secret, token }),
    });
    return await res.json();
  }
};


