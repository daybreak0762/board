// models/Comment.js

const mongoose = require('mongoose');

const CommentSchema = new mongoose.Schema({
    // 💡 작성자 ID (User 모델 참조)
    authorId: {
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User',
        required: true
    },
    // 💡 작성자 이름 (목록에 표시할 용도)
    authorUsername: {
        type: String,
        required: true
    },
    // 💡 댓글이 달린 게시글 ID (Post 모델 참조)
    postId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post',
        required: true
    },
    // 💡 댓글 내용
    content: {
        type: String,
        required: true,
        trim: true
    },
    // 💡 작성 시간
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// 댓글 조회 시 postId를 기준으로 조회하는 경우가 많으므로 인덱스를 생성해 성능을 개선
CommentSchema.index({ postId: 1, createdAt: 1 });

module.exports = mongoose.model('Comment', CommentSchema);