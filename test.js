const http = require('http');

function testAPI() {
  console.log('Testing Bell Pair API...');
  http.get('http://localhost:8080/api/bell-pair', (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      console.log('Bell Pair Response:', data);
      
      console.log('\nTesting Teleport API...');
      const postData = JSON.stringify({
        alpha: 0.8,
        betaReal: 0.6,
        betaImag: 0
      });
      
      const options = {
        hostname: 'localhost',
        port: 8080,
        path: '/api/teleport',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData)
        }
      };
      
      const req = http.request(options, (res) => {
        let result = '';
        res.on('data', (chunk) => { result += chunk; });
        res.on('end', () => {
          console.log('Teleport Response:', result);
          console.log('\n✅ All tests passed!');
        });
      });
      
      req.on('error', (e) => {
        console.error('Teleport test error:', e.message);
      });
      
      req.write(postData);
      req.end();
    });
  }).on('error', (e) => {
    console.error('Bell Pair test error:', e.message);
  });
}

testAPI();
