// Tiếng Việt. Same shape as en.js.

export default {
  meta: {
    dayTitle: 'Ngày cưới',
    albumTitle: 'Album của chúng mình',
    photosTitle: 'Ảnh',
    notFoundTitle: 'Không tìm thấy trang',
  },

  nav: {
    label: 'Menu chính',
    language: 'Ngôn ngữ',
    openMenu: 'Mở menu',
    closeMenu: 'Đóng menu',
    home: 'Trang chủ',
    theDay: 'Ngày cưới',
    where: 'Địa điểm',
    practical: 'Thông tin',
    album: 'Album',
    whatToWear: 'Trang phục',
  },

  hero: {
    alt: 'Bàn tiệc cưới ngoài trời với hoa vàng và trắng',
    caption: 'Ảnh: Bruno Ngarukiye trên Unsplash',
  },

  home: {
    announce: 'Chúng mình kết hôn',
    welcomeH: 'Trân trọng kính mời',
    welcome: 'Chúng mình rất mong được đón bạn trong ngày cưới mùa hè này. Mọi thông tin cho ngày trọng đại đều có ở đây, và sau đám cưới, đây cũng là nơi chúng mình chia sẻ ảnh, cả ảnh của bạn nữa.',
    dayH: 'Ngày cưới',
    dayLink: 'Đường đi, trang phục và thông tin cần biết',
    whereH: 'Địa điểm',
    storyH: 'Câu chuyện của chúng mình',
    story: 'Đây là nơi dành cho câu chuyện của hai bạn: hai bạn quen nhau thế nào, một chuyến đi cùng nhau, điều hai bạn đang mong chờ. Vài câu là đủ.\n\nHãy tự viết trong Nội dung → Trang chủ.',
    noteH: 'Buổi tối',
    // Paragraphs separated by a blank line.
    note: 'Dùng phần này cho những gì khách cần biết về buổi tối, ví dụ dành cho ai, thời gian hay trang phục.\n\nNếu bạn cần chế độ ăn đặc biệt, hãy báo cho chúng mình càng sớm càng tốt.',
    whatToWear: 'Nên mặc gì',
    photosH: 'Ảnh',
    seeAllPhotos: 'Xem tất cả ảnh',
    albumH: 'Sau đám cưới, đây sẽ là album ảnh của chúng mình',
    albumText: 'Hãy chụp ảnh trong ngày cưới. Sau đó bạn có thể tải ảnh lên đây ngay từ điện thoại: không cần ứng dụng, không cần tài khoản, chỉ cần mật khẩu trên thiệp mời.',
    openAlbum: 'Mở album',
  },

  // Same order as content.times.
  timeline: [
    {
      title: 'Lễ cưới',
      place: 'Tòa thị chính Riverside',
      who: 'Mời tất cả mọi người',
    },
    {
      title: 'Đồ uống và chụp ảnh',
      place: 'Trong khu vườn phía sau tòa thị chính',
      who: 'Mời tất cả mọi người',
    },
    {
      title: 'Tiệc tối',
      place: 'The Old Barn, Hilltop',
      who: 'Khách được mời',
    },
    {
      title: 'Khiêu vũ',
      place: 'The Old Barn, Hilltop',
      who: 'Khách được mời',
    },
  ],

  directions: 'Chỉ đường',

  // In the order of the day. Each venue's map link is in content.maps, in the same order.
  venues: [
    {
      town: 'Riverside',
      name: 'Tòa thị chính',
      address: [
        'Market Square',
        'Riverside',
      ],
      role: 'Lễ cưới lúc 13:00, sau đó là đồ uống trong vườn. Mời tất cả mọi người.',
      about: 'Có lối vào không bậc thang ở cửa bên.',
      points: [
        'Vui lòng đến trước 12:45.',
        'Bãi đỗ xe miễn phí ở Mill Lane.',
      ],
      // "How: where", one per line.
      travel: [
        'Tàu: ga Riverside, đi bộ 5 phút',
        'Xe buýt: tuyến 4 và 12, trạm Market Square',
      ],
    },
    {
      town: 'Hilltop',
      name: 'The Old Barn',
      address: [
        'Orchard Lane',
        'Hilltop',
      ],
      role: 'Tiệc tối lúc 17:00 và khiêu vũ từ 19:00, dành cho khách được mời.',
      about: 'Cách tòa thị chính khoảng 20 phút lái xe.',
      points: [
        'Có chỗ đỗ xe tại nơi tổ chức, và có thể đặt taxi để về cuối buổi.',
      ],
      // "How: where", one per line.
      travel: [
        'Ô tô: đi theo biển chỉ dẫn đến Orchard Farm',
        'Taxi: chúng mình sẽ gửi số điện thoại gần ngày cưới',
      ],
    },
  ],

  day: {
    title: 'Ngày cưới',
    intro: 'Mời tất cả mọi người đến dự lễ cưới và uống mừng sau đó. Tiệc tối và khiêu vũ dành cho khách được mời.',
    timetableH: 'Lịch trình',
    transferH: 'Giữa hai địa điểm',
    transferIntro: 'The Old Barn cách tòa thị chính khoảng 20 phút.',
    transfer: [
      {
        h: 'Bằng ô tô',
        b: 'Đi theo biển chỉ dẫn đến Orchard Farm. Có nhiều chỗ đỗ xe.',
      },
      {
        h: 'Đi chung xe',
        b: 'Hãy nhắn chúng mình, chúng mình sẽ kết nối bạn với những khách khác đi ô tô.',
      },
    ],
    gettingThereH: 'Đường đến',
    dressH: 'Trang phục',
    dressIntro: 'Hãy mặc những gì khiến bạn thấy thoải mái. Đây là vài gợi ý.',
    dress: [
      {
        h: 'Lý tưởng',
        b: 'Lịch sự hoặc mùa hè: vest, váy, vải lanh, màu sắc.',
      },
      {
        h: 'Nên mang theo',
        b: 'Giày thoải mái để đi trong vườn, và một chiếc áo khoác mỏng cho buổi tối.',
      },
    ],
    clubH: 'Tại địa điểm',
    diet: 'Nếu bạn cần chế độ ăn đặc biệt, hãy báo cho chúng mình càng sớm càng tốt.',
    clubNotes: [
      { h: 'Ảnh', b: 'Cứ chụp thật nhiều nhé, rồi thêm vào album sau đám cưới.' },
    ],
    questionsH: 'Câu hỏi',
    questionsIntro: 'Hãy gửi email cho một trong hai chúng mình.',
    contactLangs: [
      'tiếng Anh',
      'tiếng Anh',
    ],
    giftsH: 'Quà cưới',
    gifts: [
      'Sự có mặt của bạn là món quà lớn nhất. Nếu bạn vẫn muốn tặng gì đó, một tấm thiệp là đủ.',
    ],
    donate: 'Quyên góp cho tổ chức chúng mình chọn',
  },

  lock: {
    h: 'Album của chúng mình',
    text: 'Mật khẩu có trên thiệp mời.',
    label: 'Mật khẩu',
    button: 'Mở album',
    help: 'Bạn làm mất mật khẩu? Nhắn cho chúng mình để được gửi lại.',
    back: 'Quay lại thiệp mời',
    wrong: 'Mật khẩu không đúng. Hãy kiểm tra thiệp mời và thử lại.',
    expired: 'Đường link này không còn dùng được. Hãy dùng mật khẩu trên thiệp mời.',
  },

  album: {
    titleBefore: 'Album của chúng mình',
    titleAfter: 'Cảm ơn bạn',
    textBefore: 'Ảnh của ngày cưới sẽ xuất hiện ở đây sau đám cưới. Bạn đã có thể thêm ảnh của mình ngay bây giờ.',
    textAfter: 'Cảm ơn mọi người đã chung vui cùng chúng mình, dù có mặt hôm đó hay ở nơi xa. Chính gia đình và bạn bè đã làm nên một ngày thật đặc biệt. Đây là những bức ảnh chúng mình yêu thích nhất, cùng tất cả ảnh mọi người đã chia sẻ.',
    uploadH: 'Thêm ảnh của bạn',
    uploadText: 'Chọn bao nhiêu ảnh tùy thích. Chúng mình sẽ xem trước, sau đó ảnh sẽ hiện ở đây cho khách mời. Chúng mình cũng có thể đưa một vài ảnh lên thư viện ảnh công khai trên trang web. Dữ liệu vị trí sẽ được xóa khi tải lên.',
    nameLabel: 'Tên của bạn, để chúng mình biết cảm ơn ai',
    choose: 'Chọn ảnh',
    filterLabel: 'Hiển thị ảnh',
    everyone: 'Của mọi người',
    ours: 'Của chúng mình',
    zip: 'Tải tất cả ảnh (.zip)',
    empty: 'Chưa có ảnh nào. Hãy là người đầu tiên thêm ảnh.',
    more: 'Xem thêm ảnh',
    commentsH: 'Bình luận',
    commentsEmpty: 'Chưa có bình luận nào. Hãy là người đầu tiên nhé.',
    commentName: 'Tên của bạn',
    commentText: 'Bình luận của bạn',
    commentHint: 'Chúng mình sẽ đọc bình luận trước khi các khách khác thấy.',
    commentSend: 'Gửi bình luận',
  },

  rsvp: {
    codeH: 'Bạn có mã trên thiệp mời không?',
    codeLabel: 'Mã thiệp mời',
    codeHint: 'Mã có trên thiệp mời, ví dụ ABCD-2345.',
    codeButton: 'Tiếp tục',
    codeWrong: 'Mã không đúng. Hãy kiểm tra thiệp mời và thử lại.',
    inviteOnly: 'Vui lòng trả lời bằng đường link hoặc mã trên thiệp mời.',
    hello: 'Xin chào {name}',
    upTo: 'Tối đa {n} người.',
    nav: 'Xác nhận',
    h: 'Bạn sẽ đến chung vui chứ?',
    intro: 'Hãy cho chúng mình biết bạn có đến được không để chúng mình chuẩn bị chu đáo.',
    replyBy: 'Vui lòng trả lời trước {date}.',
    name: 'Tên của bạn',
    nameHint: 'Trả lời cho nhiều người? Hãy ghi thêm tên của họ.',
    attending: 'Bạn có đến được không?',
    yes: 'Có, mình sẽ đến',
    no: 'Rất tiếc, mình không đến được',
    party: 'Có bao nhiêu người, tính cả bạn?',
    events: 'Bạn sẽ tham dự những phần nào trong ngày?',
    diet: 'Bạn có yêu cầu gì về ăn uống không?',
    message: 'Lời nhắn cho chúng mình',
    email: 'Email của bạn',
    emailHint: 'Để chúng mình liên lạc nếu có thay đổi.',
    optional: 'không bắt buộc',
    send: 'Gửi trả lời',
    update: 'Cập nhật trả lời',
    thanks: 'Cảm ơn bạn! Chúng mình đã nhận được trả lời.',
    yourReply: 'Trả lời của bạn',
    youSaidYes: 'Bạn sẽ đến, nhóm của bạn có {n} người.',
    youSaidNo: 'Bạn không đến được. Chúng mình sẽ nhớ bạn.',
    change: 'Thay đổi trả lời',
    closed: 'Đã hết hạn trả lời. Nếu có thay đổi, hãy liên hệ với chúng mình.',
    needName: 'Vui lòng nhập tên của bạn.',
    needAttending: 'Vui lòng cho biết bạn có đến được không.',
  },

  gallery: {
    h: 'Ảnh',
    textBefore: 'Một vài bức ảnh chúng mình yêu thích trong ngày cưới. Khách mời có thể xem tất cả ảnh trong ',
    albumLink: 'album',
    textAfter: '.',
    empty: 'Chưa có ảnh nào. Hãy quay lại sau đám cưới.',
  },

  maintenance: {
    title: 'Sẽ quay lại sớm',
    text: 'Chúng mình đang cập nhật một chút cho trang web. Bạn vui lòng quay lại sau ít phút nhé.',
    retry: 'Thử lại',
    soonTitle: 'Sắp ra mắt',
    soonText: 'Trang web đám cưới của chúng mình sắp hoàn thành. Bạn quay lại sau nhé.',
  },

  notFound: {
    h: 'Không có gì ở đây',
    text: 'Không có trang nào ở địa chỉ này. Hãy xem thiệp mời hoặc album.',
    link: 'Đến thiệp mời',
  },

  // Used by the browser scripts. {name}, {i}, {n}, {status} are filled in there.
  ui: {
    madeWith: 'Trang web được làm bằng Wedding website',
    photoBy: 'Ảnh của {name}',
    weddingPhoto: 'Ảnh cưới',
    prev: 'Ảnh trước',
    next: 'Ảnh tiếp theo',
    close: 'Đóng',
    uploading: 'Đang tải lên {i}/{n}…',
    sent: {
      other: 'Cảm ơn bạn! Đã gửi {n} ảnh. Ảnh sẽ hiện sau khi chúng mình xem qua.',
    },
    added: {
      other: 'Đã thêm {n} ảnh vào album.',
    },
    failed: '{n} ảnh chưa tải lên được:',
    connection: 'Mất kết nối. Vui lòng thử lại.',
    uploadFailed: 'Tải lên thất bại ({status}).',
    like: 'Thích',
    commentPending: 'Chỉ bạn thấy bình luận này cho đến khi chúng mình duyệt.',
    commentThanks: 'Cảm ơn bạn! Bình luận sẽ hiển thị cho mọi người sau khi chúng mình đọc.',
    commentFailed: 'Chưa gửi được bình luận. Vui lòng thử lại.',
  },

  // Ready-made messages for sharing links in this language (admin → Share).
  share: {
    site: 'Trang web đám cưới của chúng mình, có mọi thông tin về ngày cưới:',
    album: 'Album ảnh đám cưới của chúng mình. Bấm vào link là xem được ngay, không cần mật khẩu:',
  },

  errors: {
    busy: 'Trang web đang bận. Vui lòng thử lại sau ít phút.',
    signIn: 'Vui lòng đăng nhập lại.',
    noPhoto: 'Không nhận được ảnh.',
    unsupported: 'Không đọc được ảnh “{file}”. Định dạng JPEG, PNG và WebP là tốt nhất.',
    tooBig: 'Ảnh này lớn hơn 40 MB.',
    uploadFailed: 'Tải lên thất bại.',
    server: 'Đã có lỗi xảy ra từ phía chúng mình.',
    tooMany: 'Thử quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.',
    commentEmpty: 'Vui lòng nhập tên và bình luận.',
  },

  support: {
    setup: 'Bạn thấy thích chứ? Nếu ứng dụng này giúp bạn tiết kiệm thời gian, bạn có thể {link}.',
    setupLink: 'mời người làm ra nó một ly cà phê',
    madeBy: 'Tạo bởi {name}',
    coffee: 'Mời mình một ly cà phê',
    newTab: '(mở trong thẻ mới)',
    panelTitle: 'Ủng hộ người làm ra ứng dụng',
    switchLabel: 'Hiện “mời một ly cà phê” cho quản trị viên',
    switchHint: 'Một đường link cảm ơn nhỏ dành cho người làm ra ứng dụng. Chỉ quản trị viên thấy, khách mời thì không.',
  },
};
