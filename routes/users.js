// routes/users.js

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User'); // User 모델 경로 확인

// ------------------------------------------------------------------
// GET /users/signup - 회원가입 폼 보여주기 (경로 통일)
// ------------------------------------------------------------------
router.get('/signup', (req, res) => {
    res.render('users/signup', { // 💡 'register' 대신 'signup'으로 변경
        message: req.flash('error') || []
    });
});

// ------------------------------------------------------------------
// POST /users/signup - 회원가입 처리 (Create User)
// ------------------------------------------------------------------
router.post('/signup', async (req, res) => {
    const { username, email, password } = req.body;

    try {
        // 1. 중복 사용자 확인
        let user = await User.findOne({ email });
        if (user) {
            req.flash('error', '이미 존재하는 이메일입니다.');
            return res.redirect('/users/signup'); 
        }

        // 2. 비밀번호 해시 (암호화)
        const salt = await bcrypt.genSalt(10); 
        const hashedPassword = await bcrypt.hash(password, salt); 

        // 3. 새 사용자 생성 및 저장
        user = new User({
            username,
            email,
            password: hashedPassword 
        });
        await user.save();

        req.flash('error', '회원가입 성공! 로그인해주세요.');
        res.redirect('/users/login'); 

    } catch (err) {
        console.error("회원가입 오류:", err);
        req.flash('error', '회원가입 중 서버 오류가 발생했습니다.');
        res.redirect('/users/signup');
    }
});

// ------------------------------------------------------------------
// GET /users/login - 로그인 폼 보여주기
// ------------------------------------------------------------------
router.get('/login', (req, res) => {
    // 💡 수정 완료: success 메시지도 함께 처리 및 message 변수 전달
    const errorMessage = req.flash('error').concat(req.flash('success'));
    res.render('users/login', {
        message: errorMessage || []
    });
});

// ------------------------------------------------------------------
// POST /users/login - 로그인 처리
// ------------------------------------------------------------------
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // 1. 사용자 찾기
        const user = await User.findOne({ email });
        if (!user) {
            req.flash('error', '잘못된 이메일 또는 비밀번호입니다.');
            return res.redirect('/users/login');
        }

        // 2. 비밀번호 비교
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            req.flash('error', '잘못된 이메일 또는 비밀번호입니다.');
            return res.redirect('/users/login');
        }

        // 3. 로그인 성공 및 세션 저장
        req.session.userId = user._id; 
        req.session.username = user.username; 
        
        res.redirect('/posts'); 

    } catch (err) {
        console.error("로그인 오류:", err);
        req.flash('error', '로그인 중 서버 오류가 발생했습니다.');
        res.redirect('/users/login');
    }
});

// ------------------------------------------------------------------
// GET /users/logout - 로그아웃 처리
// ------------------------------------------------------------------
router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Logout error:', err);
        }
        res.redirect('/posts'); // 로그아웃 후 게시판 목록으로 이동
    });
});

module.exports = router;