// config/db.js

const mongoose = require('mongoose');

// MongoDB 접속 정보를 포함하는 URL
// my_rpi_board는 데이터베이스 이름입니다. (원하는 이름으로 변경 가능)
const DB_URI = 'mongodb://localhost:27017/my_rpi_board';

const connectDB = async () => {
  try {
    // 💡 mongoose.connect를 사용하여 데이터베이스에 연결을 시도합니다.
    const conn = await mongoose.connect(DB_URI, {
      // Mongoose 6.x 이상 버전에서는 아래 옵션들은 기본값이므로 주석 처리하거나 생략해도 됩니다.
      // useNewUrlParser: true,
      // useUnifiedTopology: true
    });
    
    // 연결 성공 시 메시지 출력
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (err) {
    // 연결 실패 시 오류 메시지 출력
    console.error(`❌ Error connecting to MongoDB: ${err.message}`);
    // 프로세스를 종료하여 서버가 잘못된 상태로 계속 실행되는 것을 방지합니다.
    process.exit(1); 
  }
};

// connectDB 함수를 외부로 내보냅니다. (server.js에서 사용하기 위함)
module.exports = connectDB;