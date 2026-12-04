const c=require('crypto'),B='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let o='',v=0,n=0;
for(const x of c.randomBytes(10)){v=(v<<8)|x;n+=8;while(n>=5){o+=B[(v>>>(n-5))&31];n-=5}}
console.log('ADMIN_PASSWORD='+c.randomBytes(9).toString('base64url')+'\nADMIN_TOTP_SECRET='+o+'\n\nAdd the key in Google Authenticator: Enter a setup key, Time based. Keep these private.');
