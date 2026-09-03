const axios = require('axios');

async function run() {
  try {
    const res = await axios.get('http://localhost:5000/api/movies/10/screenings');
    console.log('API Response data:', JSON.stringify(res.data, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('Error fetching screenings:', err.message);
    if (err.response) {
      console.error('Status:', err.response.status);
      console.error('Response body:', err.response.data);
    }
    process.exit(1);
  }
}

run();
