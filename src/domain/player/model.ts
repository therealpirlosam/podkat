export type Position =
  | 'Вратарь'
  | 'Центральный защитник'
  | 'Левый защитник'
  | 'Правый защитник'
  | 'Опорный полузащитник'
  | 'Центральный полузащитник'
  | 'Атакующий полузащитник'
  | 'Левый вингер'
  | 'Правый вингер'
  | 'Центральный нападающий'

export type AvatarOptions = {
  hair: string
  hairColor: string
  skin: string
  face: string
  facialHair: string
  body: string
}
