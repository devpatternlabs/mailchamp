const http = require('http');

async function testGoogleAuthDirect() {
  const { handleGoogleLoginOrSignup } = require('./lib/google-auth');
  const profile = {
    email: 'nammaaweb.in@gmail.com',
    name: 'Namma Web',
  };

  const result = await handleGoogleLoginOrSignup(profile);
  console.log('Result:', JSON.stringify(result, null, 2));
}

testGoogleAuthDirect().catch(console.error);
