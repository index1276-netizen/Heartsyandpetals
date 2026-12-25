import re

def brand(s):
    s=re.sub(r"(?<![/@.])\b(?:DilSeCraft|DILSECRAFT)\b(?!\.com)", "Heartsyandpetals", s)
    return s.replace("DilSe<i>Craft</i>","Heartsyandpetals").replace("DilSe<span>Craft</span>","Heartsyandpetals")

mobile="""<style>@media(max-width:600px){.nav__brand .xm-word{font-size:clamp(13px,4.1vw,18px);letter-spacing:-.045em}.nav__brand{min-width:0}}</style>"""
