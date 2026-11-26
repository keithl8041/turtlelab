// Ready-made turtle drawings. They work without any AI: the studio shows them in the "Pick a drawing" picker,
// and in AI mode underneath the prompt box.
// Each `code` string uses the same commands as the Code panel. test/examples.test.js checks that every drawing
// parses, stays within the playground limits and fits on the 800×600 canvas.

export const EXAMPLES = [
  {
    id: 'happy-robot',
    title: 'Happy Robot',
    prompt: 'draw a happy robot',
    description: 'A friendly robot with a big smile and a blinking antenna.',
    explanation: 'The robot is built from rectangles: each one is two long sides and two short sides inside a repeat(2) loop. The eyes are filled circles, and the smile is a curve made from lots of tiny steps and small turns.',
    suggestions: [
      'Change color("gray") to color("#7dd3fc") to give the robot a new paint job.',
      'Make the smile bigger by changing repeat(18) to repeat(22).'
    ],
    code: `penup()
home()
pendown()
# Draw the robot head
color("gray")
pensize(3)
penup()
goto(-100, 120)
pendown()
beginfill()
repeat(2) {
  forward(200)
  right(90)
  forward(160)
  right(90)
}
endfill()
# Draw the left eye
color("white")
penup()
goto(-55, 55)
setheading(0)
pendown()
beginfill()
circle(18)
endfill()
color("black")
penup()
goto(-39, 61)
pendown()
dot(10)
# Draw the right eye
color("white")
penup()
goto(25, 55)
setheading(0)
pendown()
beginfill()
circle(18)
endfill()
color("black")
penup()
goto(41, 61)
pendown()
dot(10)
# Draw a nice smiling mouth as a curved arc, not a circle
color("green")
pensize(5)
penup()
goto(-60, 10)
pendown()
setheading(315)
repeat(18) {
  forward(7)
  left(5)
}
# Draw the antenna
color("black")
pensize(3)
penup()
goto(0, 120)
setheading(90)
pendown()
forward(45)
color("red")
dot(18)
# Draw the robot body
color("gray")
pensize(3)
penup()
goto(-80, -40)
setheading(0)
pendown()
beginfill()
repeat(2) {
  forward(160)
  right(90)
  forward(170)
  right(90)
}
endfill()
# Draw the control panel on the body
color("black")
pensize(2)
penup()
goto(-35, -90)
setheading(0)
pendown()
repeat(2) {
  forward(70)
  right(90)
  forward(50)
  right(90)
}
color("red")
penup()
goto(-20, -105)
pendown()
dot(12)
color("blue")
penup()
goto(0, -105)
pendown()
dot(12)
color("green")
penup()
goto(20, -105)
pendown()
dot(12)
# Draw the left arm
color("black")
pensize(4)
penup()
goto(-80, -60)
setheading(180)
pendown()
forward(55)
right(45)
forward(40)
dot(16)
# Draw the right arm
color("black")
penup()
goto(80, -60)
setheading(0)
pendown()
forward(55)
left(45)
forward(40)
color("black")
dot(16)
# Draw the left leg
color("black")
pensize(5)
penup()
goto(-35, -210)
setheading(270)
pendown()
forward(70)
right(90)
forward(25)
# Draw the right leg
color("black")
penup()
goto(35, -210)
setheading(270)
pendown()
forward(70)
left(90)
forward(25)`
  },
  {
    id: 'house-and-tree',
    title: 'House and Tree',
    prompt: 'draw a house and a tree',
    description: 'A cosy house with a red roof, a leafy tree and a shining sun.',
    explanation: 'The walls, door and windows are rectangles made with repeat loops. The roof is a triangle: the turtle turns 135 degrees, walks up, turns 90 and walks back down. The sun\'s rays come from a loop that walks out, draws a short line, walks back and turns 30 degrees, 12 times.',
    suggestions: [
      'Change the roof colour to "#264653" for a slate roof.',
      'Give the sun more rays: change repeat(12) to repeat(18) and right(30) to right(20).'
    ],
    code: `# Grass
penup()
goto(-400, -180)
setheading(0)
color("#6ab04c")
pendown()
beginfill()
goto(400, -180)
goto(400, -300)
goto(-400, -300)
goto(-400, -180)
endfill()
# Sun with rays
color("#f9c74f")
penup()
goto(290, 200)
pendown()
beginfill()
circle(45)
endfill()
pensize(4)
repeat(12) {
  penup()
  forward(58)
  pendown()
  forward(25)
  penup()
  backward(83)
  right(30)
}
# House walls
color("#f4a261")
pensize(2)
penup()
goto(-260, -180)
setheading(0)
pendown()
beginfill()
repeat(2) {
  forward(240)
  left(90)
  forward(180)
  left(90)
}
endfill()
# Roof
color("#c1121f")
penup()
goto(-280, 0)
setheading(0)
pendown()
beginfill()
forward(280)
left(135)
forward(198)
left(90)
forward(198)
endfill()
# Door with a golden knob
color("#7f4f24")
penup()
goto(-165, -180)
setheading(0)
pendown()
beginfill()
repeat(2) {
  forward(50)
  left(90)
  forward(90)
  left(90)
}
endfill()
color("#f9c74f")
penup()
goto(-127, -137)
dot(8)
# Windows
color("#a8dadc")
goto(-240, -75)
setheading(0)
pendown()
beginfill()
repeat(4) {
  forward(50)
  left(90)
}
endfill()
penup()
goto(-90, -75)
pendown()
beginfill()
repeat(4) {
  forward(50)
  left(90)
}
endfill()
# Window frames
color("white")
pensize(4)
penup()
goto(-215, -75)
setheading(90)
pendown()
forward(50)
penup()
goto(-240, -50)
setheading(0)
pendown()
forward(50)
penup()
goto(-65, -75)
setheading(90)
pendown()
forward(50)
penup()
goto(-90, -50)
setheading(0)
pendown()
forward(50)
# Tree trunk
color("#7f4f24")
pensize(2)
penup()
goto(170, -180)
setheading(0)
pendown()
beginfill()
repeat(2) {
  forward(40)
  left(90)
  forward(120)
  left(90)
}
endfill()
# Leafy treetop made of three circles
color("#2d6a4f")
penup()
goto(150, -40)
pendown()
beginfill()
circle(55)
endfill()
penup()
goto(230, -40)
pendown()
beginfill()
circle(55)
endfill()
color("#40916c")
penup()
goto(190, 10)
pendown()
beginfill()
circle(65)
endfill()
# Apples
color("#e63946")
penup()
goto(160, -25)
dot(16)
goto(215, 35)
dot(16)
goto(245, -55)
dot(16)
goto(180, 50)
dot(16)`
  },
  {
    id: 'star-in-square',
    title: 'Star in a Square',
    prompt: 'draw a star inside a square',
    description: 'A golden five-pointed star inside a blue square.',
    explanation: 'Two shapes, two kinds of turn! The square is four lines, turning right 90 degrees after each one: 4 × 90 = 360, one full turn. The star is five lines, turning right 144 degrees each time: 5 × 144 = 720, two full turns. That is why the star\'s lines cross in the middle.',
    suggestions: [
      'Try right(160) with repeat(9) for a spikier star.',
      'Change "#dbeafe" to "#fce7f3" to make the square pink.'
    ],
    code: `# Pale blue square
penup()
goto(-230, 230)
setheading(0)
color("#dbeafe")
beginfill()
repeat(4) {
  forward(460)
  right(90)
}
endfill()
# Blue edge: four lines, turning 90 degrees each time
color("#1d4ed8")
pensize(8)
pendown()
repeat(4) {
  forward(460)
  right(90)
}
# Golden star: five lines, turning 144 degrees each time
color("#facc15")
pensize(3)
penup()
goto(0, 181)
setheading(288)
pendown()
beginfill()
repeat(5) {
  forward(380)
  right(144)
}
endfill()
# Orange outline on top of the star
color("#f59e0b")
pensize(5)
repeat(5) {
  forward(380)
  right(144)
}
# A little sparkle in the middle of the star
color("white")
penup()
goto(0, -19)
dot(24)`
  },
  {
    id: 'flower-pot',
    title: 'Flower in a Pot',
    prompt: 'draw a flower in a pot',
    description: 'A pink flower with eight petals growing in a clay pot.',
    explanation: 'Each petal and leaf is a pointy oval made from two curves: walk a little and turn a little, six times, then turn 90 degrees and do it again. The flower repeats that petal 8 times, turning 45 degrees between petals.',
    suggestions: [
      'Change both petal colours to "#9b5de5" and "#c77dff" for a purple flower.',
      'Make the petals longer by changing forward(18) to forward(22).'
    ],
    code: `# Clay pot
penup()
goto(-80, -200)
setheading(0)
color("#c8553d")
pendown()
beginfill()
forward(160)
goto(60, -290)
goto(-60, -290)
goto(-80, -200)
endfill()
# Pot rim
color("#a63d2f")
penup()
goto(-95, -200)
pendown()
beginfill()
repeat(2) {
  forward(190)
  left(90)
  forward(28)
  left(90)
}
endfill()
# Stem
color("#2d6a4f")
pensize(10)
penup()
goto(0, -172)
setheading(90)
pendown()
forward(252)
# Two leaves: each is two curves joined together
pensize(2)
color("#52b788")
penup()
goto(0, -110)
setheading(0)
pendown()
beginfill()
repeat(2) {
  repeat(6) {
    forward(14)
    left(15)
  }
  left(90)
}
endfill()
penup()
goto(0, -60)
setheading(90)
pendown()
beginfill()
repeat(2) {
  repeat(6) {
    forward(14)
    left(15)
  }
  left(90)
}
endfill()
# Eight petals in two shades of pink
penup()
goto(0, 80)
setheading(0)
pendown()
repeat(4) {
  color("#ff4d8d")
  beginfill()
  repeat(2) {
    repeat(6) {
      forward(18)
      left(15)
    }
    left(90)
  }
  endfill()
  right(45)
  color("#ff8fb8")
  beginfill()
  repeat(2) {
    repeat(6) {
      forward(18)
      left(15)
    }
    left(90)
  }
  endfill()
  right(45)
}
# Flower centre
color("#ffd166")
beginfill()
circle(30)
endfill()
color("#f4a261")
dot(22)`
  },
  {
    id: 'rainbow',
    title: 'Rainbow',
    prompt: 'draw a rainbow with clouds',
    description: 'A seven-colour rainbow resting on two fluffy clouds.',
    explanation: 'Each stripe is half a circle: 18 small steps with a 10 degree turn after each one, which adds up to 180 degrees. Every stripe starts a bit further in and takes shorter steps, so the half-circles fit inside each other.',
    suggestions: [
      'Try pensize(12) for a thinner, more delicate rainbow.',
      'Swap the colours around to invent your own rainbow.'
    ],
    code: `# Sun peeking out
penup()
goto(300, 220)
color("#ffd166")
beginfill()
circle(40)
endfill()
# Rainbow: seven half-circles, each one a little smaller
pensize(22)
color("#ff595e")
goto(-260, -120)
setheading(85)
pendown()
repeat(18) {
  forward(45.3)
  right(10)
}
color("#ff924c")
penup()
goto(-238, -120)
setheading(85)
pendown()
repeat(18) {
  forward(41.5)
  right(10)
}
color("#ffca3a")
penup()
goto(-216, -120)
setheading(85)
pendown()
repeat(18) {
  forward(37.7)
  right(10)
}
color("#8ac926")
penup()
goto(-194, -120)
setheading(85)
pendown()
repeat(18) {
  forward(33.8)
  right(10)
}
color("#1982c4")
penup()
goto(-172, -120)
setheading(85)
pendown()
repeat(18) {
  forward(30)
  right(10)
}
color("#4267ac")
penup()
goto(-150, -120)
setheading(85)
pendown()
repeat(18) {
  forward(26.1)
  right(10)
}
color("#6a4c93")
penup()
goto(-128, -120)
setheading(85)
pendown()
repeat(18) {
  forward(22.3)
  right(10)
}
# Fluffy clouds made of overlapping circles
pensize(2)
color("#dfe9f5")
penup()
goto(-250, -140)
beginfill()
circle(45)
endfill()
goto(-195, -118)
beginfill()
circle(58)
endfill()
goto(-140, -140)
beginfill()
circle(45)
endfill()
goto(-195, -160)
beginfill()
circle(45)
endfill()
goto(250, -140)
beginfill()
circle(45)
endfill()
goto(195, -118)
beginfill()
circle(58)
endfill()
goto(140, -140)
beginfill()
circle(45)
endfill()
goto(195, -160)
beginfill()
circle(45)
endfill()`
  },
  {
    id: 'rocket',
    title: 'Rocket in Space',
    prompt: 'draw a rocket flying through space',
    description: 'A red and white rocket blasting off past the stars and the moon.',
    explanation: 'First the whole canvas is filled dark blue to make space. The nose cone is a triangle with equal sides: forward and left 120 degrees, three times. The moon is a trick: a yellow circle with a dark blue circle drawn over part of it.',
    suggestions: [
      'Make the flame longer by changing goto(0, -250) to goto(0, -290).',
      'Add more stars: copy a goto(...) and dot(...) pair and change the numbers.'
    ],
    code: `# Night sky
penup()
goto(-400, 300)
setheading(0)
color("#0b1d3a")
pendown()
beginfill()
goto(400, 300)
goto(400, -300)
goto(-400, -300)
goto(-400, 300)
endfill()
# Twinkling stars
penup()
color("white")
goto(-300, 220)
dot(6)
goto(-220, -180)
dot(4)
goto(-330, -40)
dot(5)
goto(-150, 150)
dot(4)
goto(-260, 80)
dot(3)
goto(180, 80)
dot(5)
goto(310, -120)
dot(6)
goto(220, -230)
dot(4)
goto(140, 240)
dot(3)
goto(-120, -260)
dot(5)
goto(340, 40)
dot(3)
# Crescent moon: a yellow circle with a sky-coloured circle on top
color("#ffe066")
goto(280, 190)
beginfill()
circle(45)
endfill()
color("#0b1d3a")
goto(300, 205)
beginfill()
circle(40)
endfill()
# Rocket flame
color("#f77f00")
goto(-35, -150)
pendown()
beginfill()
goto(0, -250)
goto(35, -150)
goto(-35, -150)
endfill()
color("#ffd166")
penup()
goto(-18, -150)
pendown()
beginfill()
goto(0, -205)
goto(18, -150)
goto(-18, -150)
endfill()
# Fins
color("#e63946")
penup()
goto(-50, -60)
pendown()
beginfill()
goto(-110, -170)
goto(-50, -150)
goto(-50, -60)
endfill()
penup()
goto(50, -60)
pendown()
beginfill()
goto(110, -170)
goto(50, -150)
goto(50, -60)
endfill()
# Rocket body
color("#f1f5f9")
penup()
goto(-50, -150)
setheading(0)
pendown()
beginfill()
repeat(2) {
  forward(100)
  left(90)
  forward(250)
  left(90)
}
endfill()
# Nose cone: a triangle with equal sides
color("#e63946")
penup()
goto(-50, 100)
pendown()
beginfill()
repeat(3) {
  forward(100)
  left(120)
}
endfill()
# Red stripe
penup()
goto(-50, -110)
pendown()
beginfill()
repeat(2) {
  forward(100)
  left(90)
  forward(22)
  left(90)
}
endfill()
# Round window
color("#94a3b8")
penup()
goto(0, 30)
beginfill()
circle(34)
endfill()
color("#4cc9f0")
beginfill()
circle(25)
endfill()
color("white")
goto(-9, 40)
dot(10)`
  },
  {
    id: 'fish',
    title: 'Goldfish',
    prompt: 'draw a fish under the sea',
    description: 'An orange goldfish blowing bubbles above wavy seaweed.',
    explanation: 'The fish body is two curves that meet at the nose and the tail. The turtle walks 12 small steps turning right 10 degrees each time, turns 60 degrees, then does another 12 steps back along the bottom. The tail and fins are triangles made with goto().',
    suggestions: [
      'Change the body colour "#f77f00" to "#4361ee" for a blue fish.',
      'Make the seaweed taller by changing repeat(2) to repeat(3).'
    ],
    code: `# Sea water
penup()
goto(-400, 300)
setheading(0)
color("#caf0f8")
pendown()
beginfill()
goto(400, 300)
goto(400, -300)
goto(-400, -300)
goto(-400, 300)
endfill()
# Sandy sea floor
color("#e9c46a")
penup()
goto(-400, -240)
pendown()
beginfill()
goto(400, -240)
goto(400, -300)
goto(-400, -300)
goto(-400, -240)
endfill()
# Wavy seaweed: curve left, then right, then left again
color("#2d6a4f")
pensize(8)
penup()
goto(-310, -240)
setheading(90)
pendown()
repeat(2) {
  repeat(3) {
    forward(10)
    left(10)
  }
  repeat(6) {
    forward(10)
    right(10)
  }
  repeat(3) {
    forward(10)
    left(10)
  }
}
penup()
goto(320, -240)
setheading(90)
pendown()
repeat(2) {
  repeat(3) {
    forward(10)
    right(10)
  }
  repeat(6) {
    forward(10)
    left(10)
  }
  repeat(3) {
    forward(10)
    right(10)
  }
}
# Bubbles
color("#48cae4")
pensize(3)
penup()
goto(-195, 40)
circle(8)
goto(-225, 95)
circle(12)
goto(-205, 160)
circle(16)
# Tail fin
color("#fcbf49")
pensize(2)
goto(130, 0)
pendown()
beginfill()
goto(235, 85)
goto(205, 0)
goto(235, -85)
goto(130, 0)
endfill()
# Top fin
penup()
goto(-40, 80)
pendown()
beginfill()
goto(20, 140)
goto(75, 70)
goto(-40, 80)
endfill()
# Fish body: two curves that meet at the nose and the tail
color("#f77f00")
penup()
goto(-150, 0)
setheading(55)
pendown()
beginfill()
repeat(12) {
  forward(30.2)
  right(10)
}
right(60)
repeat(12) {
  forward(30.2)
  right(10)
}
endfill()
# Gill
color("#c75000")
pensize(4)
penup()
goto(-45, 50)
setheading(250)
pendown()
repeat(6) {
  forward(15)
  left(10)
}
# Eye
penup()
color("white")
goto(-90, 22)
dot(34)
color("black")
goto(-95, 22)
dot(16)`
  },
  {
    id: 'snowman',
    title: 'Snowman',
    prompt: 'draw a snowman',
    description: 'A jolly snowman with a top hat, a carrot nose and a red scarf.',
    explanation: 'Three white circles stacked up make the body, each one smaller than the one below. Every snowball is filled white first, then outlined in grey so it stands out from the snow. The arms are lines with two short twigs at the end.',
    suggestions: [
      'Change the scarf colour "#e63946" to "#2a9d8f" for a green scarf.',
      'Make the snowman\'s head bigger by changing both circle(50) lines to circle(58).'
    ],
    code: `# Winter sky
penup()
goto(-400, 300)
setheading(0)
color("#dbeafe")
pendown()
beginfill()
goto(400, 300)
goto(400, -300)
goto(-400, -300)
goto(-400, 300)
endfill()
# Snowy ground
color("white")
penup()
goto(-400, -190)
pendown()
beginfill()
goto(400, -190)
goto(400, -300)
goto(-400, -300)
goto(-400, -190)
endfill()
# Falling snowflakes
penup()
goto(-320, 230)
dot(10)
goto(-250, 120)
dot(8)
goto(-340, 20)
dot(12)
goto(-200, -60)
dot(9)
goto(230, 240)
dot(10)
goto(320, 140)
dot(12)
goto(260, 20)
dot(8)
goto(340, -90)
dot(10)
goto(-120, 260)
dot(7)
goto(130, 200)
dot(9)
# Bottom snowball
goto(0, -150)
color("white")
beginfill()
circle(100)
endfill()
color("#94a3b8")
pensize(3)
circle(100)
# Middle snowball
goto(0, 10)
color("white")
beginfill()
circle(72)
endfill()
color("#94a3b8")
circle(72)
# Head
goto(0, 128)
color("white")
beginfill()
circle(50)
endfill()
color("#94a3b8")
circle(50)
# Stick arms with twig fingers
color("#7f4f24")
pensize(6)
goto(-65, 30)
setheading(155)
pendown()
forward(95)
left(35)
forward(25)
backward(25)
right(70)
forward(25)
penup()
goto(65, 30)
setheading(25)
pendown()
forward(95)
left(35)
forward(25)
backward(25)
right(70)
forward(25)
# Red scarf
pensize(2)
color("#e63946")
penup()
goto(-50, 70)
setheading(0)
pendown()
beginfill()
repeat(2) {
  forward(100)
  left(90)
  forward(18)
  left(90)
}
endfill()
penup()
goto(18, 72)
pendown()
beginfill()
repeat(2) {
  forward(24)
  right(90)
  forward(60)
  right(90)
}
endfill()
# Top hat with a red band
color("#1f2937")
penup()
goto(-58, 168)
pendown()
beginfill()
repeat(2) {
  forward(116)
  left(90)
  forward(12)
  left(90)
}
endfill()
penup()
goto(-36, 180)
pendown()
beginfill()
repeat(2) {
  forward(72)
  left(90)
  forward(70)
  left(90)
}
endfill()
color("#e63946")
penup()
goto(-36, 180)
pendown()
beginfill()
repeat(2) {
  forward(72)
  left(90)
  forward(12)
  left(90)
}
endfill()
# Coal eyes
penup()
color("#1f2937")
goto(-18, 142)
dot(12)
goto(18, 142)
dot(12)
# Carrot nose
color("#f77f00")
goto(0, 124)
pendown()
beginfill()
goto(48, 117)
goto(0, 112)
goto(0, 124)
endfill()
# Smile made of little coal dots
penup()
color("#1f2937")
goto(-24, 106)
dot(6)
goto(-12, 100)
dot(6)
goto(0, 98)
dot(6)
goto(12, 100)
dot(6)
goto(24, 106)
dot(6)
# Coal buttons
goto(0, 40)
dot(14)
goto(0, 10)
dot(14)
goto(0, -20)
dot(14)`
  },
  {
    id: 'cat-face',
    title: 'Cat Face',
    prompt: 'draw a cat face',
    description: 'A ginger cat with pointy ears, green eyes and long whiskers.',
    explanation: 'The ears are drawn first so the round head can cover their bottoms. Each pupil is a thin oval made from two short curves. The whiskers are straight lines that start from the same spot and point in slightly different directions.',
    suggestions: [
      'Change the fur colour "#f4a261" to "#adb5bd" for a grey cat.',
      'Make the whiskers longer by changing forward(110) to forward(140).'
    ],
    code: `# Ears (drawn first so the head covers their bottoms)
penup()
color("#f4a261")
goto(-130, 30)
pendown()
beginfill()
goto(-120, 200)
goto(-30, 110)
goto(-130, 30)
endfill()
penup()
goto(130, 30)
pendown()
beginfill()
goto(120, 200)
goto(30, 110)
goto(130, 30)
endfill()
# Pink insides of the ears
color("#f8a5c2")
penup()
goto(-110, 60)
pendown()
beginfill()
goto(-108, 165)
goto(-50, 105)
goto(-110, 60)
endfill()
penup()
goto(110, 60)
pendown()
beginfill()
goto(108, 165)
goto(50, 105)
goto(110, 60)
endfill()
# Round head
penup()
color("#f4a261")
goto(0, -30)
beginfill()
circle(150)
endfill()
color("#d17a22")
pensize(4)
circle(150)
# Stripes on the forehead
pensize(8)
goto(-30, 105)
setheading(270)
pendown()
forward(35)
penup()
goto(0, 112)
pendown()
forward(45)
penup()
goto(30, 105)
pendown()
forward(35)
# Green eyes
penup()
color("#80ed99")
goto(-58, 10)
beginfill()
circle(30)
endfill()
goto(58, 10)
beginfill()
circle(30)
endfill()
# Pupils: each one is two short curves joined into a thin oval
color("#1f2937")
pensize(2)
goto(-58, 32)
setheading(292.5)
pendown()
beginfill()
repeat(2) {
  repeat(4) {
    forward(11.5)
    right(15)
  }
  right(120)
}
endfill()
penup()
goto(58, 32)
setheading(292.5)
pendown()
beginfill()
repeat(2) {
  repeat(4) {
    forward(11.5)
    right(15)
  }
  right(120)
}
endfill()
# Twinkles in the eyes
penup()
color("white")
goto(-50, 22)
dot(8)
goto(66, 22)
dot(8)
# Rosy cheeks
color("#f8a5c2")
goto(-95, -55)
dot(34)
goto(95, -55)
dot(34)
# Nose
color("#e5989b")
goto(-16, -30)
pendown()
beginfill()
goto(16, -30)
goto(0, -48)
goto(-16, -30)
endfill()
# Mouth
color("#5c3d2e")
pensize(4)
penup()
goto(0, -48)
setheading(270)
pendown()
forward(14)
setheading(240)
repeat(8) {
  forward(6)
  right(15)
}
penup()
goto(0, -62)
setheading(300)
pendown()
repeat(8) {
  forward(6)
  left(15)
}
# Whiskers
pensize(3)
penup()
goto(-60, -45)
setheading(165)
pendown()
forward(110)
penup()
goto(-60, -45)
setheading(180)
pendown()
forward(110)
penup()
goto(-60, -45)
setheading(195)
pendown()
forward(110)
penup()
goto(60, -45)
setheading(15)
pendown()
forward(110)
penup()
goto(60, -45)
setheading(0)
pendown()
forward(110)
penup()
goto(60, -45)
setheading(345)
pendown()
forward(110)`
  },
  {
    id: 'sailboat',
    title: 'Sailboat',
    prompt: 'draw a sailboat on the sea',
    description: 'A little sailboat bobbing on the waves on a sunny day.',
    explanation: 'The sky and sea are two big filled rectangles. A second strip of sea is drawn over the bottom of the boat so it looks like it is floating in the water. Each wave and seagull wing is a small curve: forward a little, turn a little, again and again.',
    suggestions: [
      'Move the sun by changing goto(-290, 200) to goto(290, 200).',
      'Make a stormy sea: change the sea colour "#1d70b8" to "#264653".'
    ],
    code: `# Sky
penup()
goto(-400, 300)
setheading(0)
color("#bde0fe")
pendown()
beginfill()
goto(400, 300)
goto(400, -90)
goto(-400, -90)
goto(-400, 300)
endfill()
# Sea
color("#1d70b8")
penup()
goto(-400, -90)
pendown()
beginfill()
goto(400, -90)
goto(400, -300)
goto(-400, -300)
goto(-400, -90)
endfill()
# Sun
color("#ffd60a")
penup()
goto(-290, 200)
beginfill()
circle(50)
endfill()
# Boat hull
color("#8b5a2b")
goto(-180, -60)
pendown()
beginfill()
goto(180, -60)
goto(120, -135)
goto(-120, -135)
goto(-180, -60)
endfill()
# More sea over the bottom of the boat, so it floats in the water
color("#1d70b8")
penup()
goto(-400, -112)
setheading(0)
pendown()
beginfill()
goto(400, -112)
goto(400, -300)
goto(-400, -300)
goto(-400, -112)
endfill()
# Mast
color("#5c3d1e")
pensize(8)
penup()
goto(0, -60)
setheading(90)
pendown()
forward(270)
# Big white sail
color("white")
pensize(2)
penup()
goto(12, -40)
pendown()
beginfill()
goto(12, 200)
goto(160, -40)
goto(12, -40)
endfill()
# Small red sail
color("#e63946")
penup()
goto(-12, -40)
pendown()
beginfill()
goto(-12, 160)
goto(-130, -40)
goto(-12, -40)
endfill()
# Flag
penup()
goto(0, 210)
pendown()
beginfill()
goto(-50, 195)
goto(0, 180)
goto(0, 210)
endfill()
# Waves
color("white")
pensize(3)
penup()
goto(-350, -160)
setheading(60)
pendown()
repeat(8) {
  forward(6)
  right(15)
}
penup()
goto(-210, -215)
setheading(60)
pendown()
repeat(8) {
  forward(6)
  right(15)
}
penup()
goto(-60, -175)
setheading(60)
pendown()
repeat(8) {
  forward(6)
  right(15)
}
penup()
goto(80, -230)
setheading(60)
pendown()
repeat(8) {
  forward(6)
  right(15)
}
penup()
goto(220, -170)
setheading(60)
pendown()
repeat(8) {
  forward(6)
  right(15)
}
penup()
goto(300, -255)
setheading(60)
pendown()
repeat(8) {
  forward(6)
  right(15)
}
# Seagulls: two little curves side by side
color("#334155")
penup()
goto(150, 200)
setheading(60)
pendown()
repeat(2) {
  repeat(6) {
    forward(7)
    right(20)
  }
  left(120)
}
penup()
goto(240, 150)
setheading(60)
pendown()
repeat(2) {
  repeat(6) {
    forward(6)
    right(20)
  }
  left(120)
}`
  },
  {
    id: 'rainbow-rosette',
    title: 'Rainbow Rosette',
    prompt: 'draw a colourful spinning pattern',
    description: 'Thirty-six colourful squares spun around the middle.',
    explanation: 'This drawing uses a loop inside a loop. The inner repeat(4) draws one square. After each square the turtle turns right 10 degrees and changes colour. 36 squares × 10 degrees = 360 degrees, one full spin.',
    suggestions: [
      'Change right(10) to right(20) and the outer repeat(6) to repeat(3) for fewer squares.',
      'Change repeat(4) to repeat(3) and right(90) to right(120) to spin triangles instead.'
    ],
    code: `# A ring of 36 squares, turning a little after each one
pensize(3)
penup()
goto(0, 0)
setheading(0)
pendown()
repeat(6) {
  color("#ff595e")
  repeat(4) {
    forward(140)
    right(90)
  }
  right(10)
  color("#ff924c")
  repeat(4) {
    forward(140)
    right(90)
  }
  right(10)
  color("#ffca3a")
  repeat(4) {
    forward(140)
    right(90)
  }
  right(10)
  color("#8ac926")
  repeat(4) {
    forward(140)
    right(90)
  }
  right(10)
  color("#1982c4")
  repeat(4) {
    forward(140)
    right(90)
  }
  right(10)
  color("#6a4c93")
  repeat(4) {
    forward(140)
    right(90)
  }
  right(10)
}
# A golden dot in the middle
color("#ffd166")
dot(30)`
  },
  {
    id: 'turtle',
    title: 'Turtle Friend',
    prompt: 'draw a turtle',
    description: 'Our turtle friend seen from above, with a patterned shell.',
    explanation: 'The legs, head and tail are drawn first, then the big round shell goes on top. The shell pattern is a hexagon (6 sides, turning 60 degrees each time) with 6 lines reaching out to the edge of the shell.',
    suggestions: [
      'Change the shell colour "#2d6a4f" to "#9c6644" for a brown tortoise.',
      'Make the head bigger by changing circle(45) to circle(55).'
    ],
    code: `# Grass
penup()
goto(-400, 300)
setheading(0)
color("#d8f3dc")
pendown()
beginfill()
goto(400, 300)
goto(400, -300)
goto(-400, -300)
goto(-400, 300)
endfill()
# Little flowers in the grass
penup()
color("#ff8fab")
goto(-300, 200)
dot(16)
goto(280, -210)
dot(16)
goto(-250, -190)
dot(16)
color("#ffd166")
goto(300, 220)
dot(16)
goto(-330, -40)
dot(16)
goto(330, 60)
dot(16)
# Four legs
color("#52b788")
goto(85, 105)
beginfill()
circle(34)
endfill()
goto(85, -105)
beginfill()
circle(34)
endfill()
goto(-85, 105)
beginfill()
circle(34)
endfill()
goto(-85, -105)
beginfill()
circle(34)
endfill()
# Tail
goto(-125, 12)
pendown()
beginfill()
goto(-185, 0)
goto(-125, -12)
goto(-125, 12)
endfill()
# Head
penup()
goto(170, 0)
beginfill()
circle(45)
endfill()
# Eyes
color("white")
goto(188, 20)
dot(18)
goto(188, -20)
dot(18)
color("#111827")
goto(192, 20)
dot(9)
goto(192, -20)
dot(9)
# Shell
color("#2d6a4f")
goto(0, 0)
beginfill()
circle(130)
endfill()
color("#1b4332")
pensize(6)
circle(130)
# Shell pattern: a hexagon in the middle
color("#40916c")
pensize(4)
goto(-30, -52)
setheading(0)
pendown()
beginfill()
repeat(6) {
  forward(60)
  left(60)
}
endfill()
color("#1b4332")
repeat(6) {
  forward(60)
  left(60)
}
# Lines from the hexagon out to the edge of the shell
penup()
goto(0, 0)
setheading(0)
repeat(6) {
  forward(60)
  pendown()
  forward(70)
  penup()
  backward(130)
  left(60)
}`
  }
];
