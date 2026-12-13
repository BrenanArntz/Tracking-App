// config.js
const isProduction = window.location.hostname === 'yourdomain.com';

window.SUPABASE_CONFIG = isProduction
  ? {
      url: 'https://toexpyjgwlmmehjpapoj.supabase.co',
      anonKey: 'sb_publishable_kUeWOWXvVUedTCrFSJDXWQ_kRbtzjTr',
    }
  : {
      url: 'https://umdpwjxbmjvtsdqyjegj.supabase.co',
      anonKey: 'sb_publishable_wBokf31sYRa4STyXFR65yQ_nYl_VdmB',
    };