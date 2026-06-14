const http = require('http');

const API_HOST = '127.0.0.1';
const API_PORT = 5000;

// Helper function to make HTTP requests using Node's native http module
function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: API_HOST,
      port: API_PORT,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let parsed = data;
        if (res.headers['content-type'] && res.headers['content-type'].includes('application/json')) {
          try {
            parsed = JSON.parse(data);
          } catch (_) {}
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: parsed
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('🏁 STARTING URL SHORTENER FULL INTEGRATION API TESTS');
  console.log('====================================================\n');

  const randomEmail = `testuser_${Math.random().toString(36).substring(2, 8)}@example.com`;
  const password = 'testpassword123';
  let token = '';
  let testUrlId = '';
  const testAlias = `custom_${Math.random().toString(36).substring(2, 6)}`;

  try {
    // 1. Sign Up
    console.log(`[TEST 1] Registering user: ${randomEmail}`);
    const signupRes = await request('POST', '/api/auth/signup', { email: randomEmail, password });
    if (signupRes.statusCode === 201 && signupRes.data.token) {
      token = signupRes.data.token;
      console.log('✅ Sign Up Succeeded. Token received.\n');
    } else {
      throw new Error(`Sign Up Failed: ${JSON.stringify(signupRes.data)}`);
    }

    // 2. Log In
    console.log('[TEST 2] Logging in user');
    const loginRes = await request('POST', '/api/auth/login', { email: randomEmail, password });
    if (loginRes.statusCode === 200 && loginRes.data.token) {
      console.log('✅ Log In Succeeded.\n');
    } else {
      throw new Error(`Log In Failed: ${JSON.stringify(loginRes.data)}`);
    }

    // 3. Create URL with Custom Alias
    console.log(`[TEST 3] Shortening URL with custom alias: "${testAlias}"`);
    const createRes = await request('POST', '/api/urls', 
      { originalUrl: 'https://www.google.com', customAlias: testAlias },
      { Authorization: `Bearer ${token}` }
    );
    if (createRes.statusCode === 201 && createRes.data.shortCode === testAlias) {
      testUrlId = createRes.data._id;
      console.log(`✅ URL Shortening Succeeded. Short Code: ${createRes.data.shortCode}\n`);
    } else {
      throw new Error(`URL Shortening Failed: ${JSON.stringify(createRes.data)}`);
    }

    // 4. Test Redirection (Should track click)
    console.log(`[TEST 4] Simulating click on short link: GET /r/${testAlias}`);
    const redirectRes = await request('GET', `/r/${testAlias}`, null, {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });
    if (redirectRes.statusCode === 302 && redirectRes.headers.location === 'https://www.google.com') {
      console.log('✅ Redirection Succeeded. Redirected to destination website with 302 code.\n');
    } else {
      throw new Error(`Redirection Failed: Status: ${redirectRes.statusCode}, Location: ${redirectRes.headers.location}`);
    }

    // Wait 1 second to ensure async log writing is done
    await new Promise(r => setTimeout(r, 1000));

    // 5. Verify Click Logged (Get Link list)
    console.log('[TEST 5] Fetching user links list');
    const listRes = await request('GET', '/api/urls', null, { Authorization: `Bearer ${token}` });
    const match = listRes.data.find(u => u._id === testUrlId);
    if (match && match.clickCount === 1) {
      console.log('✅ Click Count updated successfully to 1.\n');
    } else {
      throw new Error(`Click count verification failed. Link list: ${JSON.stringify(listRes.data)}`);
    }

    // 6. Verify Detailed Stats (Authenticated)
    console.log('[TEST 6] Fetching detailed URL stats');
    const statsRes = await request('GET', `/api/urls/${testUrlId}/stats`, null, { Authorization: `Bearer ${token}` });
    if (statsRes.statusCode === 200 && statsRes.data.clickCount === 1) {
      console.log('✅ Analytics retrieved. Clicks count matches.');
      console.log(`   - Browser: ${JSON.stringify(statsRes.data.browserStats)}`);
      console.log(`   - Device: ${JSON.stringify(statsRes.data.deviceStats)}`);
      console.log(`   - Daily Trends: ${JSON.stringify(statsRes.data.dailyTrends)}\n`);
    } else {
      throw new Error(`Stats Fetch Failed: ${JSON.stringify(statsRes.data)}`);
    }

    // 7. Verify Public Stats Page
    console.log('[TEST 7] Fetching public stats page');
    const publicStatsRes = await request('GET', `/api/public/urls/${testAlias}/stats`);
    if (publicStatsRes.statusCode === 200 && publicStatsRes.data.clickCount === 1) {
      console.log('✅ Public Stats Endpoint Succeeded. Correct stats returned without auth header.\n');
    } else {
      throw new Error(`Public Stats Failed: ${JSON.stringify(publicStatsRes.data)}`);
    }

    // 8. Bulk URL Creation
    console.log('[TEST 8] testing bulk URL creation via CSV data structure');
    const bulkRes = await request('POST', '/api/urls/bulk', {
      urls: [
        { originalUrl: 'https://github.com', customAlias: `gh_${testAlias}` },
        { originalUrl: 'https://wikipedia.org' }
      ]
    }, { Authorization: `Bearer ${token}` });
    if (bulkRes.statusCode === 201 && bulkRes.data.count === 2) {
      console.log(`✅ Bulk URL Creation Succeeded. Created ${bulkRes.data.count} shortened links.\n`);
    } else {
      throw new Error(`Bulk Creation Failed: ${JSON.stringify(bulkRes.data)}`);
    }

    // 9. Delete URL
    console.log('[TEST 9] Deleting test URL');
    const deleteRes = await request('DELETE', `/api/urls/${testUrlId}`, null, { Authorization: `Bearer ${token}` });
    if (deleteRes.statusCode === 200) {
      console.log('✅ Link Deletion Succeeded.\n');
    } else {
      throw new Error(`Deletion Failed: ${JSON.stringify(deleteRes.data)}`);
    }

    // 10. Check Redirect fails after deletion
    console.log('[TEST 10] Checking redirect endpoint for deleted link');
    const finalRedirectRes = await request('GET', `/r/${testAlias}`);
    if (finalRedirectRes.statusCode === 404) {
      console.log('✅ Deletion verified. Short link now correctly returns 404.\n');
    } else {
      throw new Error(`Redirect did not fail after deletion! Status: ${finalRedirectRes.statusCode}`);
    }

    console.log('====================================================');
    console.log('🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY!');
    console.log('====================================================');

  } catch (error) {
    console.error('\n❌ TEST RUN ENCOUNTERED AN ERROR:');
    console.error(error.message);
    process.exit(1);
  }
}

runTests();
