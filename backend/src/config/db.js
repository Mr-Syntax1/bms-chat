import mongoose from 'mongoose';

// تنظیمات بهینه برای پلن Free M0 برای نهایت 50 یا 80 کاربر
const MONGO_OPTIONS = {
  maxPoolSize: 10,              // حداکثر 10 connection همزمان
  minPoolSize: 2,               // حداقل 2 connection باز نگه دار
  maxConnecting: 2,             // حداکثر 2 connection جدید همزمان
  
  serverSelectionTimeoutMS: 8000,  // 8 ثانیه timeout
  socketTimeoutMS: 60000,          // 60 ثانیه socket timeout
  connectTimeoutMS: 10000,         // 10 ثانیه اتصال اولیه
  
  retryWrites: true,
  retryReads: true,
};

export async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, MONGO_OPTIONS);
    console.log('✅ MongoDB connected');
    console.log(`   Pool Size: ${MONGO_OPTIONS.maxPoolSize} connections`);
    
    // لاگ خطاها
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB error:', err.message);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB disconnected');
    });
    
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    
    // Retry بعد از 5 ثانیه
    console.log('🔄 Retrying in 5 seconds...');
    setTimeout(() => connectDB(), 5000);
  }
}