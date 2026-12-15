const { PRACTICE_CHARACTERS } = require('../../utils/morse.js')
const cwAudio = require('../../utils/cw-audio.js')
const { addKochScore } = require('../../utils/score-history.js')

const ORDER = 'KMURESNAPTLWI.JZ=FOY,VGCQ?HBDX/1234567890'
const ROUND_SIZE = 25
const LESSON_KEY = 'kochLesson'

function containsTouch(rect, touch) {
  return touch.clientX >= rect.left && touch.clientX < rect.right
    && touch.clientY >= rect.top && touch.clientY < rect.bottom
}

function lessonKeys(lesson) {
  const pool = ORDER.slice(0, lesson + 1)
  return PRACTICE_CHARACTERS.map(value => ({ value, enabled: pool.includes(value) }))
}

function groupCharacters(characters, answer) {
  return Array.from({ length: 5 }, (_, group) => (
    { index: group, characters: Array.from({ length: 5 }, (_, offset) => {
      const index = group * 5 + offset
      const value = characters[index]
      return { index, value: value || '·', wrong: Boolean(answer && value !== answer[index]) }
    }) }
  ))
}

Page({
  data: {
    lesson: 1,
    wpm: 15,
    effectiveWpm: 15,
    keys: lessonKeys(1),
    previewLesson: 0,
    answer: '',
    input: '',
    inputGroups: groupCharacters(''),
    answerGroups: [],
    submitted: false,
    isPlaying: false,
    rounds: 0,
    total: 0,
    correct: 0,
    accuracy: 0,
    keyPreview: null,
    highlightedIndex: -1,
  },

  onLoad() {
    const lesson = Number(wx.getStorageSync(LESSON_KEY))
    this.selectLesson(Number.isInteger(lesson) && lesson >= 1 && lesson <= 40 ? lesson : 1)
  },

  onShow() {
    const { wpm, effectiveWpm = wpm } = getApp().globalData.cwSettings
    this.setData({ wpm, effectiveWpm })
  },

  selectLesson(lesson) {
    this.clearInputHighlight()
    this.cancelKeyTouch()
    this.stopPlayback()
    this.setData({
      lesson,
      previewLesson: 0,
      keys: lessonKeys(lesson),
      answer: '',
      input: '',
      inputGroups: groupCharacters(''),
      answerGroups: [],
      submitted: false,
      rounds: 0,
      total: 0,
      correct: 0,
      accuracy: 0,
    })
    this.scoreWpm = null
  },

  changeLesson(event) {
    this.applyLesson(Number(event.detail.value))
  },

  previewLessonChange(event) {
    const previewLesson = Number(event.detail.value)
    this.setData({ previewLesson, keys: lessonKeys(previewLesson) })
  },

  stepLesson(event) {
    const step = Number(event.currentTarget.dataset.step)
    this.applyLesson(Math.min(40, Math.max(1, this.data.lesson + step)))
  },

  applyLesson(lesson) {
    if (lesson === this.data.lesson) {
      this.setData({ previewLesson: 0, keys: lessonKeys(lesson) })
      return
    }
    this.selectLesson(lesson)
    wx.setStorageSync(LESSON_KEY, lesson)
  },

  nextRound() {
    this.clearInputHighlight()
    this.cancelKeyTouch()
    const pool = ORDER.slice(0, this.data.lesson + 1)
    const answer = Array.from({ length: ROUND_SIZE }, () => pool[Math.floor(Math.random() * pool.length)]).join('')
    const { wpm, frequency, effectiveWpm = wpm } = getApp().globalData.cwSettings
    this.roundAudio = { wpm, frequency, effectiveWpm }
    this.setData({
      answer,
      input: '',
      inputGroups: groupCharacters(''),
      answerGroups: [],
      submitted: false,
    })
    this.playCurrent()
  },

  replay() {
    if (this.data.isPlaying) this.stopPlayback()
    else this.playCurrent()
  },

  playCurrent() {
    if (!this.data.answer) return
    this.stopPlayback()
    const duration = cwAudio.play(this.data.answer.match(/.{5}/g).join(' '), this.roundAudio)
    if (duration <= 0) return
    this.setData({ isPlaying: true })
    this.playbackTimer = setTimeout(() => {
      this.playbackTimer = null
      this.setData({ isPlaying: false })
    }, duration)
  },

  stopPlayback() {
    clearTimeout(this.playbackTimer)
    this.playbackTimer = null
    cwAudio.stop()
    if (this.data.isPlaying) this.setData({ isPlaying: false })
  },

  startKeyTouch(event) {
    if (this.keyTouch || event.touches.length !== 1) return
    const touch = event.changedTouches[0]
    const { value, backspace } = event.currentTarget.dataset
    if (backspace ? (!this.data.input || this.data.submitted) : !lessonKeys(this.data.lesson).some(key => key.value === value && key.enabled)) return

    if (this.data.answer && !this.data.submitted && (backspace || this.data.input.length < ROUND_SIZE)) {
      this.vibrateKey()
    }

    const gesture = { id: touch.identifier, backspace, touch, moves: [], rects: null }
    this.keyTouch = gesture
    wx.createSelectorQuery().in(this).selectAll('.quick-key')
      .fields({ rect: true, size: true, dataset: true }, rects => {
        if (this.keyTouch !== gesture) return
        gesture.rects = rects || []
        this.updateKeyTouch(gesture)
      }).exec()
  },

  vibrateKey() {
    clearTimeout(this.keyVibrationTimer)
    const { kochVibration = 1 } = getApp().globalData.cwSettings
    const type = [null, 'medium', 'heavy', 'heavy'][kochVibration]
    if (!type || typeof wx.vibrateShort !== 'function') return
    let pulsesRemaining = kochVibration === 3 ? 5 : 1
    const pulse = () => {
      wx.vibrateShort({ type, fail() {} })
      pulsesRemaining -= 1
      this.keyVibrationTimer = pulsesRemaining > 0 ? setTimeout(pulse, 50) : null
    }
    pulse()
  },

  moveKeyTouch(event) {
    this.trackKeyTouch(event, false)
  },

  endKeyTouch(event) {
    this.trackKeyTouch(event, true)
  },

  trackKeyTouch(event, ended) {
    const gesture = this.keyTouch
    const touch = gesture && event.changedTouches.find(item => item.identifier === gesture.id)
    if (!touch || gesture.ended) return
    gesture.touch = touch
    gesture.ended = ended
    if (gesture.backspace) gesture.moves.push(touch)
    this.updateKeyTouch(gesture)
  },

  updateKeyTouch(gesture) {
    if (!gesture.rects) return
    let key
    if (gesture.backspace) {
      const rect = gesture.rects.find(item => item.dataset.backspace)
      if (!rect || gesture.moves.some(touch => !containsTouch(rect, touch))) {
        this.cancelKeyTouch()
        return
      }
      if (containsTouch(rect, gesture.touch)) key = rect
      gesture.moves = []
    } else {
      const enabled = ORDER.slice(0, this.data.lesson + 1)
      key = gesture.rects.find(item => item.dataset.value && enabled.includes(item.dataset.value) && containsTouch(item, gesture.touch))
    }

    if (gesture.ended) {
      this.cancelKeyTouch()
      if (key && gesture.backspace) this.backspace()
      else if (key) this.enterCharacter(key.dataset.value)
    } else if (key !== gesture.previewKey) {
      gesture.previewKey = key
      this.setData({ keyPreview: key ? this.previewForKey(key) : null })
    }
  },

  previewForKey(key) {
    const { windowWidth, windowHeight } = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
    const inset = 4
    const width = Math.min(key.width * 1.25, windowWidth - inset * 2)
    const height = Math.min(key.height * 1.5, windowHeight - inset * 2)
    const left = Math.min(windowWidth - width - inset, Math.max(inset, key.left + (key.width - width) / 2))
    const above = key.top - height - inset
    const top = Math.min(windowHeight - height - inset, Math.max(inset, above >= inset ? above : key.bottom + inset))
    return { left, top, width, height, label: key.dataset.backspace ? '←' : key.dataset.value }
  },

  cancelKeyTouch() {
    this.keyTouch = null
    if (this.data.keyPreview) this.setData({ keyPreview: null })
  },

  enterCharacter(value) {
    const { answer, input, lesson, submitted } = this.data
    if (!ORDER.slice(0, lesson + 1).includes(value)) return
    if (!answer) {
      wx.showToast({ title: '请先点击下一轮', icon: 'none' })
      return
    }
    if (submitted || input.length >= ROUND_SIZE) return
    const nextInput = input + value
    clearTimeout(this.inputHighlightTimer)
    this.setData({ input: nextInput, inputGroups: groupCharacters(nextInput), highlightedIndex: input.length })
    this.inputHighlightTimer = setTimeout(() => this.clearInputHighlight(), 220)
  },

  clearInputHighlight() {
    clearTimeout(this.inputHighlightTimer)
    this.inputHighlightTimer = null
    if (this.data.highlightedIndex !== -1) this.setData({ highlightedIndex: -1 })
  },

  backspace() {
    if (this.data.submitted) return
    this.clearInputHighlight()
    const input = this.data.input.slice(0, -1)
    this.setData({ input, inputGroups: groupCharacters(input) })
  },

  submit() {
    const { answer, input, submitted } = this.data
    if (submitted || !answer || input.length !== ROUND_SIZE) return
    this.clearInputHighlight()
    this.cancelKeyTouch()
    const roundCorrect = input.split('').filter((value, index) => value === answer[index]).length
    const sameSpeed = this.scoreWpm === this.roundAudio.wpm && this.scoreEffectiveWpm === this.roundAudio.effectiveWpm
    const rounds = sameSpeed ? this.data.rounds : 0
    const total = (sameSpeed ? this.data.total : 0) + ROUND_SIZE
    const correct = (sameSpeed ? this.data.correct : 0) + roundCorrect
    this.scoreWpm = this.roundAudio.wpm
    this.scoreEffectiveWpm = this.roundAudio.effectiveWpm
    this.stopPlayback()
    this.setData({
      submitted: true,
      inputGroups: groupCharacters(input, answer),
      answerGroups: groupCharacters(answer),
      rounds: rounds + 1,
      total,
      correct,
      accuracy: Math.round(correct * 100 / total),
    })
  },

  recordScore() {
    const { lesson, rounds, total, correct, accuracy } = this.data
    if (!rounds) {
      wx.showToast({ title: '请先完成并提交一轮', icon: 'none' })
      return
    }
    try {
      addKochScore({
        recordedAt: Date.now(), lesson, rounds, total, correct, accuracy,
        wpm: this.scoreWpm, effectiveWpm: this.scoreEffectiveWpm,
      })
      wx.showToast({ title: '成绩已记录', icon: 'success' })
    } catch (error) {
      wx.showToast({ title: '历史成绩保存失败，请重试', icon: 'none' })
    }
  },

  openHistory() {
    wx.navigateTo({ url: '/pages/history/history?mode=koch' })
  },

  onHide() {
    this.clearInputHighlight()
    clearTimeout(this.keyVibrationTimer)
    this.cancelKeyTouch()
    this.stopPlayback()
  },
  onUnload() { this.onHide() },
})
