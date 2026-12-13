export const DEFAULT_AVATAR = '/avatars/user-lin.png'

const AVATAR_FILES = [
  'user-lin.png',
  'member-chen.png',
  '白发老奶奶.png',
  '白发老爷爷.png',
  '白发眼镜男士.png',
  '棒球帽男孩.png',
  '短发男孩.png',
  '短发女士.png',
  '发髻女士_2.png',
  '发髻女士.png',
  '卷发眼镜男士.png',
  '刘海女孩.png',
  '双丸子头女孩.png',
  '眼镜男士.png',
  '运动男孩.png',
  '长发女士_2.png',
  '长发女士.png'
] as const

export const AVATAR_OPTIONS: string[] = AVATAR_FILES.map((file) => `/avatars/${file}`)
