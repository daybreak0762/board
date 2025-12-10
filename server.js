// C:\dayBreak\board\server.js

// ----------------------------------------------------
// 1. 모듈 로드
// ----------------------------------------------------
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const flash = require('connect-flash');
const path = require('path');
const cookieParser = require('cookie-parser'); // 쿠키 파서 추가 (필요 시)

// 라우터 모듈 로드
const usersRouter = require('./routes/users');
const postsRouter = require('./routes/posts');

const app = express();
const PORT = 3000;


// ----------------------------------------------------
// 2. MongoDB 연결 설정
// ----------------------------------------------------
const MONGODB_URI = 'mongodb://localhost:27017/my_rpi_board'; // DB 주소 확인
mongoose.connect(MONGODB_URI)
    .then(() => console.log('MongoDB connected successfully'))
    .catch(err => console.error('MongoDB connection error:', err));


// ----------------------------------------------------
// 3. 미들웨어 설정
// ----------------------------------------------------

// 3.1 뷰 엔진 설정 (EJS)
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// 3.2 정적 파일 경로 설정
app.use(express.static(path.join(__dirname, 'public')));

// 3.3 요청 본문 파싱
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
// app.use(cookieParser()); // 필요한 경우

// 3.4 세션 설정
app.use(session({
    secret: 'secretkeyforsession',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

// 3.5 Flash 메시지 미들웨어 등록 (req.flash 오류 해결)
app.use(flash()); 

// 3.6 로컬 변수 미들웨어 (모든 뷰에서 로그인 상태 및 변수 사용 가능하게 함)
app.use((req, res, next) => {
    // 세션에서 사용자 정보 가져오기
    res.locals.isLoggedIn = !!req.session.userId; 
    res.locals.username = req.session.username;
    res.locals.userId = req.session.userId;
    
    // EJS에서 flash 메시지를 바로 사용할 수 있도록 설정 (선택 사항)
    // res.locals.error = req.flash('error'); 
    // res.locals.success = req.flash('success');
    
    next();
});


// ----------------------------------------------------
// 4. 라우터 연결
// ----------------------------------------------------
app.use('/users', usersRouter);
app.use('/posts', postsRouter);

// 홈('/') 요청이 로그인 페이지로 리다이렉트되도록 수정
app.get('/', (req, res) => {
    res.redirect('/users/login'); // <<<<<<< 이 부분이 수정되었습니다.
});

// ----------------------------------------------------
// 5. 서버 시작
// ----------------------------------------------------
app.listen(PORT, () => {
    console.log(`Express server listening on port ${PORT}`);
    console.log(`Access at http://localhost:${PORT}`);
});