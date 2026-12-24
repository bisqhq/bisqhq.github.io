
// ==========================================
// 0. Firebaseの初期化設定
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyD9akRIqeCSudPy1x4KpkKZAh1u6fKrKzI",
    authDomain: "memo-clap.firebaseapp.com",
    databaseURL: "https://memo-clap-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "memo-clap",
    storageBucket: "memo-clap.firebasestorage.app",
    messagingSenderId: "423068827849",
    appId: "1:423068827849:web:18b4db62aef819b94c8d18"
};

// Firebaseの初期化
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

const db = firebase.database();


// ==========================================
// 1. メモ・ブログ記事データ
// ==========================================

// ★現在使用しているmemoPostsをそのまま残す

const memoPosts = [
    {
        id: "post-20261224",
        date: "2026.12.24",
        text: "もう好きってことを隠さなくてよくなった爆豪が好きな子に拗ねたように言う「やだ」ばかり集めたい。言葉そのものでも、態度でも。",
        moreText: "",
    },
    {
        id: "post-20261221",
        date: "2026.12.21",
        text: '<span style="color:#888; font-size:10px;">𖡡　固定</span><br>小ネタや小ネタ未満のぼやきを雑多に呟きます。詳しくは追記にて。',
        moreText: "基本的に爆豪。夢やただの推し語りなど。たまに別ジャンルも。<br>♡は何回でも押せます。誰が押したかはこちらではわかりません。いっぱい押してね！",
        pinned: true,
    }
];


// ==========================================
// 2. 画面描画とページ送りの処理
// ==========================================

let currentPage = 1;
const itemsPerPage = 10;

// Firebaseの監視処理を管理
const clapListeners = new Map();

// 既存の監視をすべて解除
function removeClapListeners() {
    clapListeners.forEach(function(listener) {
        listener.ref.off('value', listener.callback);
    });

    clapListeners.clear();
}

$(function() {
    renderMemo();

    // PAGETOP
    $('.top').click(function() {
        $('body, html').animate({ scrollTop: 0 }, 500);
        return false;
    });
});

function renderMemo() {

    // 前のページのFirebase監視を解除
    removeClapListeners();

    const container = $('#memo-container');
    container.empty();

// 固定記事を先頭に、それ以外を後ろに並べる
const sortedPosts = [
    ...memoPosts.filter(post => post.pinned),
    ...memoPosts.filter(post => !post.pinned)
];

const startIndex = (currentPage - 1) * itemsPerPage;
const endIndex = startIndex + itemsPerPage;
const currentPosts = sortedPosts.slice(startIndex, endIndex);

    if (currentPosts.length === 0) {
        container.html(
            '<section><p style="text-align:center;">記事がありません。</p></section>'
        );
        return;
    }

    $.each(currentPosts, function(index, post) {

        let moreHtml = '';

        if (post.moreText && post.moreText.trim() !== '') {
            moreHtml = `
                <p class="more">
                    <a href="javascript:void(0);" onclick="toggleMore(this)">続きを読む</a>
                </p>
            `;
        }

        const formLink = post.formUrl ||
            'https://wavebox.me/wave/bm4tc1fdf2s2zz8k/';

        const postHtml = `
            <section>
                <p class="date">${post.date}</p>
                <main>
                    <p>${post.text}</p>

                    ${post.moreText
                        ? `<div class="more-content">${post.moreText}</div>`
                        : ''
                    }

                    <div class="foot">
                        <p class="social">

                            <!-- ハート＋カウント -->
                            <a href="javascript:void(0);"
                               class="clap-btn"
                               onclick="animateClap(this, '${post.id}')">
                                <span class="lnr lnr-heart"></span>
                                <span class="clap-count"
                                      id="count-${post.id}">0</span>
                            </a>

                            <!-- Wavebox -->
                            <a href="${formLink}"
                               target="_blank"
                               rel="noopener noreferrer"
                               onclick="$(this).find('.lnr-bubble').addClass('active bounce');">
                                <span class="lnr lnr-bubble"></span>
                            </a>

                        </p>

                        ${moreHtml}
                    </div>
                </main>
            </section>
        `;

        container.append(postHtml);

        // Firebaseからカウントをリアルタイム取得
        const clapRef = db.ref('claps/' + post.id);

const callback = function(snapshot) {
    const count = Number(snapshot.val()) || 0;

    const countElement = document.getElementById(
        'count-' + post.id
    );

    if (countElement) {
        countElement.textContent = count;

        // 0なら非表示、1以上なら表示
countElement.style.visibility =
    count > 0 ? 'visible' : 'hidden';
    }
};

        clapRef.on('value', callback);

        // 監視情報を保存
        clapListeners.set(post.id, {
            ref: clapRef,
            callback: callback
        });

    });

updatePagination(endIndex, sortedPosts.length);
}


// ==========================================
// 3. 続きを読むの開閉
// ==========================================

function toggleMore(element) {

    const $this = $(element);
    const $moreContent = $this.closest('main').find('.more-content');

    $moreContent.slideToggle(300, function() {

        if ($moreContent.is(':visible')) {
            $this.text('閉じる');
        } else {
            $this.text('続きを読む');
        }

    });
}


// ==========================================
// 4. ページ送り
// ==========================================

function updatePagination(endIndex, totalPosts) {

    if (endIndex < totalPosts) {

        $('#btn-next').html(`
            <a href="javascript:void(0);" onclick="changePage(1)">
                <i>NEXT</i>
                <span class="lnr lnr-arrow-right-circle"></span>
            </a>
        `).removeClass('disabled');

    } else {

        $('#btn-next').html(`
            <i>NEXT</i>
            <span class="lnr lnr-arrow-right-circle"></span>
        `).addClass('disabled');

    }

    if (currentPage > 1) {

        $('#btn-prev').html(`
            <a href="javascript:void(0);" onclick="changePage(-1)">
                <i>PREV</i>
                <span class="lnr lnr-arrow-left-circle"></span>
            </a>
        `).removeClass('disabled');

    } else {

        $('#btn-prev').html(`
            <i>PREV</i>
            <span class="lnr lnr-arrow-left-circle"></span>
        `).addClass('disabled');

    }

}

function changePage(direction) {

    currentPage += direction;

    renderMemo();

    $('body, html').animate({ scrollTop: 0 }, 300);

}


// ==========================================
// 5. ハートのアニメーション
//    ＋ Firebaseカウント送信
// ==========================================

function animateClap(element, postId) {

    const $btn = $(element);
    const $heart = $btn.find('.lnr-heart');

    const clapRef = db.ref('claps/' + postId);

    // Firebaseでカウントを1増やす
    clapRef.transaction(

        function(currentCount) {
            return (currentCount || 0) + 1;
        },

        function(error, committed) {

            if (error) {
                console.error('拍手の送信に失敗しました:', error);
                return;
            }

            if (!committed) {
                return;
            }

            // 成功した場合のみアニメーション
            $heart.addClass('active');

            $heart.removeClass('bounce');

            void $heart[0].offsetWidth;

            $heart.addClass('bounce');

            // +1 ポップアップ
            const $pop = $('<span class="clap-pop-num">+1</span>');

            $btn.append($pop);

            setTimeout(function() {
                $pop.remove();
            }, 600);

        }

    );

}
