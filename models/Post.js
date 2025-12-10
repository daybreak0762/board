// models/Post.js

const mongoose = require('mongoose');

const PostSchema = new mongoose.Schema({
    // 💡 추가: 작성자(User)의 ID를 저장하는 필드
    authorId: {
        type: mongoose.Schema.Types.ObjectId, // MongoDB의 ObjectId 타입으로 저장
        ref: 'User', // User 모델을 참조함
        required: true 
    },
    // 💡 추가: 게시판 목록에 표시할 사용자 ID (세션에서 가져온 username)
    authorUsername: {
        type: String,
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    content: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Post', PostSchema);