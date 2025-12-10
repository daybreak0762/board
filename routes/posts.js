// routes/posts.js

const express = require('express');
const router = express.Router();
const Post = require('../models/Post'); 
const Comment = require('../models/Comment'); // Comment 모델 추가

// --- 미들웨어 정의 ---

// 로그인 상태를 확인하는 미들웨어
const ensureAuthenticated = (req, res, next) => {
    // 세션에 userId가 있는지 확인
    if (req.session.userId) {
        return next(); // 로그인 되어 있으면 다음 라우터 로직으로 진행
    }
    // 로그인되어 있지 않으면 로그인 폼으로 리다이렉트
    res.redirect('/users/login'); 
};

// 작성자 여부를 확인하는 미들웨어 (수정/삭제 시 사용)
const ensureAuthor = async (req, res, next) => {
    try {
        // 게시글 ID로 게시글을 조회
        const post = await Post.findById(req.params.id).lean();
        
        // 게시글이 없거나, 로그인 ID와 게시글의 authorId가 다르면 접근 거부 (403 Forbidden)
        if (!post || post.authorId.toString() !== req.session.userId.toString()) {
            return res.status(403).render('error', { message: '권한이 없습니다.' });
        }
        // 권한이 있으면 다음 로직으로 진행하며 post 객체를 req에 저장
        req.post = post; 
        next();
    } catch (err) {
        console.error(err);
        res.status(500).render('error', { message: '게시글 접근 오류가 발생했습니다.' });
    }
};

// --- 게시글 CRUD 라우팅 ---

// 1. GET /posts - 게시글 목록 페이지 (READ All)
router.get('/', async (req, res) => {
  try {
    // postNumber를 기준으로 내림차순 정렬 (최신 글이 위로)
    const posts = await Post.find().sort({ postNumber: 'desc' }).lean(); 
    res.render('posts/list', { posts: posts }); 
  } catch (err) {
    console.error(err);
    res.status(500).render('error', { message: '게시글 목록을 불러오는 데 실패했습니다.' });
  }
});

// 2. GET /posts/write - 글쓰기 폼 페이지 (CREATE 폼, 로그인 필수)
router.get('/write', ensureAuthenticated, (req, res) => {
  res.render('posts/write'); 
});

// 3. POST /posts - 새 게시글 등록 처리 (CREATE 처리, 로그인 필수)
router.post('/', ensureAuthenticated, async (req, res) => {
    try {
        const { title, content } = req.body;
        
        const newPost = {
            title,
            content,
            authorId: req.session.userId,       // 세션에서 가져온 사용자 ID
            authorUsername: req.session.username // 세션에서 가져온 사용자 이름
        };
        
        await Post.create(newPost);
        res.redirect('/posts'); // 목록 페이지로 리다이렉트
    } catch (err) {
        console.error(err);
        res.status(500).render('error', { message: '게시글 저장에 실패했습니다.' });
    }
});

// 4. GET /posts/:id - 특정 게시글 상세 보기 (READ One)
router.get('/:id', async (req, res) => {
    try {
        const postId = req.params.id;
        const post = await Post.findById(postId).lean();

        if (!post) {
            return res.status(404).render('error', { message: '게시글을 찾을 수 없습니다.' });
        }
        
        // 해당 게시글의 댓글 목록을 조회
        const comments = await Comment.find({ postId: postId })
                                      .sort({ createdAt: 'asc' }) 
                                      .lean();

        // 로그인된 사용자가 이 게시글의 작성자인지 확인
        const isAuthor = req.session.userId && post.authorId.toString() === req.session.userId.toString();

        // 뷰에 post, comments, isAuthor 정보를 함께 전달
        res.render('posts/detail', { 
            post: { ...post, isAuthor: isAuthor },
            comments: comments 
        });
    } catch (err) {
        console.error(err);
        res.status(500).render('error', { message: '게시글을 불러오는 데 실패했습니다.' });
    }
});

// 5. GET /posts/edit/:id - 게시글 수정 폼 (UPDATE 폼, 로그인 및 작성자 필수)
router.get('/edit/:id', ensureAuthenticated, ensureAuthor, (req, res) => {
    // ensureAuthor 미들웨어 덕분에 req.post에 게시글 데이터가 있음
    res.render('posts/edit', { post: req.post });
});

// 6. POST /posts/:id - 게시글 수정 처리 (UPDATE 처리, 로그인 및 작성자 필수)
router.post('/:id', ensureAuthenticated, ensureAuthor, async (req, res) => {
    try {
        const { title, content } = req.body;
        
        // postNumber와 authorId는 수정하지 않음
        await Post.findByIdAndUpdate(req.params.id, {
            title,
            content
        });

        res.redirect(`/posts/${req.params.id}`); // 상세 페이지로 리다이렉트
    } catch (err) {
        console.error(err);
        res.status(500).render('error', { message: '게시글 수정에 실패했습니다.' });
    }
});


// 7. POST /posts/delete/:id - 게시글 삭제 처리 (DELETE 처리, 로그인 및 작성자 필수)
// Note: 실제 운영에서는 method-override를 사용하여 router.delete를 사용하는 것을 권장합니다.
router.post('/delete/:id', ensureAuthenticated, ensureAuthor, async (req, res) => {
    try {
        // 💡 게시글 삭제 시 해당 게시글의 모든 댓글도 함께 삭제 (선택 사항)
        await Comment.deleteMany({ postId: req.params.id }); 
        
        await Post.findByIdAndDelete(req.params.id);
        res.redirect('/posts'); // 목록 페이지로 리다이렉트
    } catch (err) {
        console.error(err);
        res.status(500).render('error', { message: '게시글 삭제에 실패했습니다.' });
    }
});

// ----------------------------------------------------
// 댓글 라우팅: 댓글 작성 처리 (CREATE Comment, 로그인 필수)
// ----------------------------------------------------
router.post('/:id/comments', ensureAuthenticated, async (req, res) => {
    try {
        const { content } = req.body;
        const postId = req.params.id; // 게시글 ID
        
        const newComment = {
            postId: postId,
            content: content,
            authorId: req.session.userId,
            authorUsername: req.session.username
        };
        
        await Comment.create(newComment);
        
        // 댓글 작성 후 게시글 상세 페이지로 리다이렉트
        res.redirect(`/posts/${postId}`); 
    } catch (err) {
        console.error(err);
        res.status(500).render('error', { message: '댓글 작성에 실패했습니다.' });
    }
});

// 댓글 작성자 여부를 확인하는 미들웨어
const ensureCommentAuthor = async (req, res, next) => {
    try {
        const comment = await Comment.findById(req.params.commentId).lean(); // URL에서 댓글 ID를 가져옵니다.
        
        // 댓글이 없거나, 로그인 ID와 댓글의 authorId가 다르면 접근 거부 (403 Forbidden)
        if (!comment || comment.authorId.toString() !== req.session.userId.toString()) {
            return res.status(403).render('error', { message: '댓글을 삭제할 권한이 없습니다.' });
        }
        // 권한이 있으면 댓글 객체를 req에 저장하고 다음 로직으로 진행
        req.comment = comment; 
        next();
    } catch (err) {
        console.error("댓글 작성자 확인 오류:", err);
        res.status(500).render('error', { message: '댓글 삭제 권한 확인 중 오류가 발생했습니다.' });
    }
};

// 💡 새로운 라우터: 댓글 삭제 처리 (DELETE Comment, 로그인 및 작성자 필수)
// POST /posts/:postId/comments/delete/:commentId
// ----------------------------------------------------
router.post('/:postId/comments/delete/:commentId', ensureAuthenticated, ensureCommentAuthor, async (req, res) => {
    try {
        const postId = req.params.postId;
        
        // 1. 댓글 삭제
        await Comment.findByIdAndDelete(req.params.commentId);
        
        // 2. 삭제 후 게시글 상세 페이지로 리다이렉트
        res.redirect(`/posts/${postId}`); 
    } catch (err) {
        console.error("댓글 삭제 오류:", err);
        res.status(500).render('error', { message: '댓글 삭제에 실패했습니다.' });
    }
});


module.exports = router;