def near($a;$b): (($a-$b)|if .<0 then -. else . end)<0.000001;
.height as $h | .radius as $r |
($h >= 2*$r) and (.anchors.ground == [0,0,0]) and
(.anchors.center == [0,($h/2),0]) and
(.anchors.eye_reference[0]==0 and .anchors.eye_reference[2]==0 and .anchors.eye_reference[1]>0 and .anchors.eye_reference[1]<$h) and
(.anchors.facing_reference[0]==0 and near(.anchors.facing_reference[1];$h/2) and near(.anchors.facing_reference[2];$r))
