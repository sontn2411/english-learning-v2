-- Seed dữ liệu từ vựng từ vocal.txt vào cấu trúc 6 bảng của English Learning V2 (SQLite / Turso)
-- Toàn bộ câu ví dụ đều chứa đúng từ khóa để hỗ trợ tự động tạo bài tập Điền từ vào chỗ trống (fill_blank).

INSERT OR IGNORE INTO topics (name, is_default, created_at) VALUES
  ('Gia đình', 1, datetime('now')),
  ('Công việc', 1, datetime('now')),
  ('Du lịch', 1, datetime('now')),
  ('Mua sắm', 1, datetime('now')),
  ('Ẩm thực', 1, datetime('now')),
  ('Hàng ngày', 1, datetime('now')),
  ('Nhà cửa', 0, datetime('now')),
  ('Thể thao', 0, datetime('now'));

INSERT OR IGNORE INTO vocabularies (
  word, meaning_vi, definition_en, ipa, part_of_speech, level,
  examples_json, synonyms_json, antonyms_json, collocations_json,
  notes, topic_id, status, mastery_level, correct_count, wrong_count,
  consecutive_correct, next_review_at, created_at, updated_at
) VALUES
('apartment', 'căn hộ', 'a set of rooms for living in, usually on one floor of a building', '/əˈpɑːrt.mənt/', 'noun', 'A1',
 '[{"en":"I live in a small apartment near the park.","vi":"Tôi sống trong một căn hộ nhỏ gần công viên."}]',
 '["flat"]', '["house"]', '["rent an apartment","two-bedroom apartment"]',
 '', (SELECT id FROM topics WHERE name = 'Nhà cửa'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('vegetarian', 'người ăn chay / món chay', 'a person who does not eat meat or fish', '/ˌvedʒ.əˈter.i.ən/', 'noun', 'A2',
 '[{"en":"My sister is a vegetarian so she eats lots of vegetables.","vi":"Chị tôi là người ăn chay nên chị ấy ăn rất nhiều rau."}]',
 '["plant-based"]', '["meat-eater"]', '["vegetarian food","vegetarian restaurant"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('delicious', 'ngon miệng', 'having a very pleasant taste or smell', '/dɪˈlɪʃ.əs/', 'adjective', 'A1',
 '[{"en":"This soup is really delicious!","vi":"Món súp này thực sự rất ngon!"}]',
 '["tasty","yummy"]', '["tasteless","awful"]', '["look delicious","taste delicious"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('dessert', 'món tráng miệng', 'sweet food eaten at the end of a meal', '/dɪˈzɜːrt/', 'noun', 'A1',
 '[{"en":"We had ice cream for dessert after dinner.","vi":"Chúng tôi ăn kem làm món tráng miệng sau bữa tối."}]',
 '["sweet"]', '["starter"]', '["have dessert","order dessert"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('spicy', 'cay', 'having a strong hot flavor from spices', '/ˈspaɪ.si/', 'adjective', 'A2',
 '[{"en":"I like spicy food with chili.","vi":"Tôi thích đồ ăn cay có ớt."}]',
 '["hot"]', '["mild","bland"]', '["spicy food","spicy sauce"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('enough', 'đủ', 'as much or as many as necessary', '/ɪˈnʌf/', 'determiner', 'A2',
 '[{"en":"Do we have enough water for the trip?","vi":"Chúng ta có đủ nước cho chuyến đi không?"}]',
 '["sufficient"]', '["insufficient"]', '["enough time","enough money"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('toast', 'bánh mì nướng', 'sliced bread made brown and crisp by heating', '/toʊst/', 'noun', 'A1',
 '[{"en":"I usually eat toast and eggs for breakfast.","vi":"Tôi thường ăn bánh mì nướng và trứng vào bữa sáng."}]',
 '["grilled bread"]', '[]', '["a slice of toast","butter and toast"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('available', 'có sẵn / rảnh', 'able to be bought, used, or reached', '/əˈveɪ.lə.bəl/', 'adjective', 'A2',
 '[{"en":"Is this shirt available in a larger size?","vi":"Chiếc áo này có sẵn cỡ lớn hơn không?"}]',
 '["free","ready"]', '["unavailable","busy"]', '["available now","become available"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('fresh', 'tươi mới', 'recently made, picked, or not frozen or old', '/freʃ/', 'adjective', 'A1',
 '[{"en":"She buys fresh fruit at the market every morning.","vi":"Cô ấy mua trái cây tươi ở chợ mỗi sáng."}]',
 '["new","crisp"]', '["stale","old"]', '["fresh fruit","fresh air","fresh water"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('have a seat', 'mời ngồi / ngồi xuống', 'a polite phrase used to ask someone to sit down', '/hæv ə siːt/', 'phrase', 'A1',
 '[{"en":"Please come in and have a seat.","vi":"Mời bạn vào trong và ngồi xuống."}]',
 '["sit down"]', '["stand up"]', '["please have a seat"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('shoe', 'chiếc giày', 'a covering for the foot, usually made of leather or cloth', '/ʃuː/', 'noun', 'A1',
 '[{"en":"I cannot find my left shoe.","vi":"Tôi không tìm thấy chiếc giày bên trái của mình."}]',
 '["footwear"]', '[]', '["a pair of shoes","running shoe"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('downstairs', 'tầng dưới / xuống lầu', 'on or to a lower floor of a building', '/ˌdaʊnˈsterz/', 'adverb', 'A1',
 '[{"en":"Mom is cooking dinner downstairs.","vi":"Mẹ đang nấu bữa tối ở tầng dưới."}]',
 '["below"]', '["upstairs"]', '["go downstairs","wait downstairs"]',
 '', (SELECT id FROM topics WHERE name = 'Nhà cửa'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('upstairs', 'tầng trên / lên lầu', 'on or to a higher floor of a building', '/ˌʌpˈsterz/', 'adverb', 'A1',
 '[{"en":"My bedroom is upstairs on the second floor.","vi":"Phòng ngủ của tôi ở tầng trên, tại lầu hai."}]',
 '["above"]', '["downstairs"]', '["go upstairs","room upstairs"]',
 '', (SELECT id FROM topics WHERE name = 'Nhà cửa'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('tall', 'cao', 'having a greater than average height', '/tɔːl/', 'adjective', 'A1',
 '[{"en":"My brother is very tall.","vi":"Anh trai tôi rất cao."}]',
 '["high"]', '["short"]', '["tall building","tall person"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('manager', 'người quản lý', 'a person who is in charge of a business or team', '/ˈmæn.ɪ.dʒɚ/', 'noun', 'A2',
 '[{"en":"Please ask the store manager for help.","vi":"Vui lòng nhờ người quản lý cửa hàng giúp đỡ."}]',
 '["supervisor","boss"]', '["employee"]', '["project manager","store manager"]',
 '', (SELECT id FROM topics WHERE name = 'Công việc'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('socks', 'đôi tất / vớ', 'pieces of clothing worn on the feet inside shoes', '/sɑːks/', 'noun', 'A1',
 '[{"en":"He wears warm socks in the winter.","vi":"Anh ấy đi tất ấm vào mùa đông."}]',
 '[]', '[]', '["a pair of socks","white socks"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('doll', 'búp bê', 'a small toy that looks like a person or baby', '/dɑːl/', 'noun', 'A1',
 '[{"en":"The little girl loves playing with her doll.","vi":"Bé gái thích chơi với con búp bê của mình."}]',
 '["toy"]', '[]', '["play with a doll"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('another', 'một cái khác / thêm một', 'one more person or thing of the same kind', '/əˈnʌð.ɚ/', 'determiner', 'A1',
 '[{"en":"Would you like another cup of tea?","vi":"Bạn có muốn thêm một tách trà nữa không?"}]',
 '["one more"]', '[]', '["another day","another one"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('another doll', 'một con búp bê khác', 'one more doll in addition to the first one', '/əˈnʌð.ɚ dɑːl/', 'phrase', 'A1',
 '[{"en":"She wants to buy another doll for her sister.","vi":"Cô ấy muốn mua thêm một con búp bê khác cho em gái."}]',
 '[]', '[]', '["buy another doll"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('another cake', 'một cái bánh khác', 'one more cake of the same or different kind', '/əˈnʌð.ɚ keɪk/', 'phrase', 'A1',
 '[{"en":"Let us bake another cake for the party.","vi":"Hãy nướng thêm một cái bánh khác cho bữa tiệc."}]',
 '[]', '[]', '["make another cake"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('hat', 'cái mũ / nón', 'a covering worn on the head', '/hæt/', 'noun', 'A1',
 '[{"en":"Put on your hat because it is sunny outside.","vi":"Đội mũ vào vì ngoài trời đang nắng."}]',
 '["cap"]', '[]', '["wear a hat","sun hat"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('maybe', 'có lẽ / có thể', 'used to show that something is possible but not certain', '/ˈmeɪ.bi/', 'adverb', 'A1',
 '[{"en":"Maybe we can go to the beach tomorrow.","vi":"Có lẽ ngày mai chúng ta có thể đi biển."}]',
 '["perhaps"]', '["definitely"]', '["maybe later","maybe tomorrow"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('broken', 'bị hỏng / bị vỡ', 'damaged and no longer working or in one piece', '/ˈbroʊ.kən/', 'adjective', 'A2',
 '[{"en":"My phone screen is broken.","vi":"Màn hình điện thoại của tôi bị vỡ rồi."}]',
 '["damaged"]', '["fixed","working"]', '["broken glass","broken phone"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('fridge', 'tủ lạnh', 'a kitchen appliance that keeps food and drinks cold', '/frɪdʒ/', 'noun', 'A1',
 '[{"en":"Please put the milk back in the fridge.","vi":"Vui lòng cất sữa lại vào tủ lạnh."}]',
 '["refrigerator"]', '["oven"]', '["in the fridge","open the fridge"]',
 '', (SELECT id FROM topics WHERE name = 'Nhà cửa'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('o''clock', 'giờ đúng', 'used after a number from one to twelve to say the exact hour', '/əˈklɑːk/', 'adverb', 'A1',
 '[{"en":"Our class starts at eight o''clock.","vi":"Lớp học của chúng tôi bắt đầu lúc tám giờ đúng."}]',
 '[]', '[]', '["at eight o''clock","nine o''clock"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('four', 'số bốn (4)', 'the number 4', '/fɔːr/', 'number', 'A1',
 '[{"en":"There are four chairs around the table.","vi":"Có bốn chiếc ghế quanh bàn."}]',
 '[]', '[]', '["four o''clock","four people"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('it''s three thirty', 'bây giờ là 3 giờ 30', 'a sentence telling the time 3:30', '/ɪts θriː ˈθɜːr.ti/', 'phrase', 'A1',
 '[{"en":"Look at the clock, it''s three thirty already.","vi":"Nhìn đồng hồ kìa, bây giờ đã là 3 giờ 30 rồi."}]',
 '["half past three"]', '[]', '[]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('yet', 'vẫn chưa / chưa', 'used in questions and negatives to ask or say if something has happened up to now', '/jet/', 'adverb', 'A2',
 '[{"en":"Have you finished your homework yet?","vi":"Bạn đã làm xong bài tập về nhà chưa?"}]',
 '["so far"]', '["already"]', '["not yet","ready yet"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('train station', 'nhà ga tàu hỏa', 'a place where trains stop for passengers to get on and off', '/ˈtreɪn ˌsteɪ.ʃən/', 'noun', 'A1',
 '[{"en":"The train station is ten minutes from here.","vi":"Nhà ga tàu hỏa cách đây mười phút."}]',
 '["railway station"]', '["airport"]', '["near the train station"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('almost', 'gần như / suýt', 'very nearly, but not completely', '/ˈɔːl.moʊst/', 'adverb', 'A2',
 '[{"en":"It is almost time to go home.","vi":"Gần như đã đến giờ về nhà rồi."}]',
 '["nearly"]', '["barely"]', '["almost ready","almost finished"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('nearest', 'gần nhất', 'closest in distance or time', '/ˈnɪr.ɪst/', 'adjective', 'A2',
 '[{"en":"Where is the nearest bus stop?","vi":"Trạm xe buýt gần nhất ở đâu?"}]',
 '["closest"]', '["farthest"]', '["nearest station","nearest hospital"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('eight', 'số tám (8)', 'the number 8', '/eɪt/', 'number', 'A1',
 '[{"en":"I wake up at eight every Sunday.","vi":"Tôi thức dậy lúc tám giờ mỗi Chủ nhật."}]',
 '[]', '[]', '["eight hours","eight years old"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('nine', 'số chín (9)', 'the number 9', '/naɪn/', 'number', 'A1',
 '[{"en":"The shop opens at nine in the morning.","vi":"Cửa hàng mở cửa lúc chín giờ sáng."}]',
 '[]', '[]', '["nine o''clock","from nine to five"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('fifteen', 'số mười lăm (15)', 'the number 15', '/ˌfɪfˈtiːn/', 'number', 'A1',
 '[{"en":"I waited for fifteen minutes at the gate.","vi":"Tôi đã đợi mười lăm phút ở cổng."}]',
 '[]', '[]', '["fifteen minutes","fifteen dollars"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('customs', 'hải quan', 'the place at an airport or border where bags are checked', '/ˈkʌs.təmz/', 'noun', 'A2',
 '[{"en":"Passengers must go through customs after landing.","vi":"Hành khách phải đi qua cửa hải quan sau khi hạ cánh."}]',
 '["border control"]', '[]', '["go through customs","customs officer"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('player', 'người chơi / cầu thủ', 'a person who takes part in a sport or game', '/ˈpleɪ.ɚ/', 'noun', 'A1',
 '[{"en":"He is a famous soccer player.","vi":"Anh ấy là một cầu thủ bóng đá nổi tiếng."}]',
 '["athlete"]', '[]', '["soccer player","team player"]',
 '', (SELECT id FROM topics WHERE name = 'Thể thao'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('soccer', 'bóng đá', 'a game played by two teams kicking a round ball', '/ˈsɑː.kɚ/', 'noun', 'A1',
 '[{"en":"We play soccer in the park every afternoon.","vi":"Chúng tôi chơi bóng đá ở công viên mỗi buổi chiều."}]',
 '["football"]', '[]', '["play soccer","soccer match"]',
 '', (SELECT id FROM topics WHERE name = 'Thể thao'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('both', 'cả hai', 'the two people or things together', '/boʊθ/', 'determiner', 'A1',
 '[{"en":"Both of my parents work in the city.","vi":"Cả hai bố mẹ tôi đều làm việc ở thành phố."}]',
 '["the two"]', '["neither"]', '["both of us","both sides"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('tennis', 'quần vợt', 'a sport in which players hit a ball over a net with rackets', '/ˈten.ɪs/', 'noun', 'A1',
 '[{"en":"Do you want to play tennis this weekend?","vi":"Cuối tuần này bạn có muốn chơi quần vợt không?"}]',
 '[]', '[]', '["play tennis","tennis court"]',
 '', (SELECT id FROM topics WHERE name = 'Thể thao'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('sports', 'thể thao', 'games and physical activities with rules', '/spɔːrts/', 'noun', 'A1',
 '[{"en":"Watching sports on TV is very exciting.","vi":"Xem thể thao trên TV rất thú vị."}]',
 '["athletics"]', '[]', '["play sports","sports center"]',
 '', (SELECT id FROM topics WHERE name = 'Thể thao'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('baseball', 'bóng chày', 'a team sport played with a bat and ball on a diamond field', '/ˈbeɪs.bɔːl/', 'noun', 'A1',
 '[{"en":"Baseball is very popular in America and Japan.","vi":"Bóng chày rất phổ biến ở Mỹ và Nhật Bản."}]',
 '[]', '[]', '["play baseball","baseball cap"]',
 '', (SELECT id FROM topics WHERE name = 'Thể thao'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('favorite', 'yêu thích nhất', 'liked more than all others', '/ˈfeɪ.vər.ɪt/', 'adjective', 'A1',
 '[{"en":"Blue is my favorite color.","vi":"Xanh dương là màu yêu thích nhất của tôi."}]',
 '["preferred"]', '["least favorite"]', '["favorite food","favorite movie"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('lot', 'rất nhiều', 'a large number or amount', '/lɑːt/', 'noun', 'A1',
 '[{"en":"Thank you a lot for your help!","vi":"Cảm ơn bạn rất nhiều vì đã giúp đỡ!"}]',
 '["much","many"]', '["little"]', '["a lot of","thanks a lot"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('basketball', 'bóng rổ', 'a game where two teams throw a ball through a high net', '/ˈbæs.kət.bɔːl/', 'noun', 'A1',
 '[{"en":"They play basketball at school after class.","vi":"Họ chơi bóng rổ ở trường sau giờ học."}]',
 '[]', '[]', '["play basketball","basketball team"]',
 '', (SELECT id FROM topics WHERE name = 'Thể thao'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('boring', 'nhàm chán', 'not interesting or exciting', '/ˈbɔːr.ɪŋ/', 'adjective', 'A1',
 '[{"en":"The movie was so boring that I fell asleep.","vi":"Bộ phim chán đến nỗi tôi ngủ quên mất."}]',
 '["dull"]', '["interesting","exciting"]', '["boring book","find it boring"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('cook', 'nấu ăn / đầu bếp', 'to prepare food by heating it', '/kʊk/', 'verb', 'A1',
 '[{"en":"I like to cook dinner for my family.","vi":"Tôi thích nấu bữa tối cho gia đình."}]',
 '["prepare food"]', '[]', '["cook dinner","good cook"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('saturdays', 'vào các ngày thứ Bảy', 'every Saturday or on Saturday mornings/evenings', '/ˈsæt.ɚ.deɪz/', 'noun', 'A1',
 '[{"en":"We usually go shopping on Saturdays.","vi":"Chúng tôi thường đi mua sắm vào các ngày thứ Bảy."}]',
 '[]', '[]', '["on Saturdays"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('rest', 'nghỉ ngơi', 'to stop working or moving in order to relax', '/rest/', 'verb', 'A1',
 '[{"en":"You look tired, so you should rest for a while.","vi":"Bạn trông mệt rồi, hãy nghỉ ngơi một chút đi."}]',
 '["relax"]', '["work"]', '["take a rest","get some rest"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('sweep', 'quét (nhà/sàn)', 'to clean a floor or surface using a broom', '/swiːp/', 'verb', 'A2',
 '[{"en":"I sweep the kitchen floor every morning.","vi":"Tôi quét sàn bếp mỗi buổi sáng."}]',
 '["clean"]', '[]', '["sweep the floor"]',
 '', (SELECT id FROM topics WHERE name = 'Nhà cửa'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('always', 'luôn luôn', 'at all times; on every occasion', '/ˈɔːl.weɪz/', 'adverb', 'A1',
 '[{"en":"She always brushes her teeth before bed.","vi":"Cô ấy luôn luôn đánh răng trước khi đi ngủ."}]',
 '["every time"]', '["never"]', '["always remember","always happy"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('usually', 'thường xuyên', 'in the way that most often happens', '/ˈjuː.ʒu.ə.li/', 'adverb', 'A1',
 '[{"en":"I usually drink coffee at 7 a.m.","vi":"Tôi thường uống cà phê lúc 7 giờ sáng."}]',
 '["normally","often"]', '["rarely"]', '["as usual","usually go"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('floor', 'sàn nhà / tầng', 'the flat surface inside a room that you walk on', '/flɔːr/', 'noun', 'A1',
 '[{"en":"Do not sit on the cold floor.","vi":"Đừng ngồi trên sàn nhà lạnh."}]',
 '["ground"]', '["ceiling"]', '["on the floor","second floor"]',
 '', (SELECT id FROM topics WHERE name = 'Nhà cửa'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('wash', 'rửa / giặt', 'to clean something with water and soap', '/wɑːʃ/', 'verb', 'A1',
 '[{"en":"Remember to wash your hands before eating.","vi":"Nhớ rửa tay trước khi ăn nhé."}]',
 '["clean","rinse"]', '[]', '["wash hands","wash dishes","wash clothes"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('week', 'tuần', 'a period of seven days', '/wiːk/', 'noun', 'A1',
 '[{"en":"We have an English test next week.","vi":"Tuần tới chúng tôi có bài kiểm tra tiếng Anh."}]',
 '[]', '[]', '["last week","next week","every week"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('month', 'tháng', 'one of the twelve periods of time in a year', '/mʌnθ/', 'noun', 'A1',
 '[{"en":"My birthday is next month.","vi":"Sinh nhật của tôi vào tháng sau."}]',
 '[]', '[]', '["this month","next month","every month"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('am', 'buổi sáng (trước 12h trưa)', 'used after a time between midnight and noon', '/ˌeɪˈem/', 'adverb', 'A1',
 '[{"en":"The train leaves at 8 AM.","vi":"Chuyến tàu khởi hành lúc 8 giờ sáng."}]',
 '["in the morning"]', '["pm"]', '["7 AM","9 AM"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('pm', 'buổi chiều / tối (sau 12h trưa)', 'used after a time between noon and midnight', '/ˌpiːˈem/', 'adverb', 'A1',
 '[{"en":"We usually have dinner at 7 PM.","vi":"Chúng tôi thường ăn tối lúc 7 giờ tối."}]',
 '["in the evening"]', '["am"]', '["2 PM","8 PM"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('breakfast', 'bữa sáng', 'the first meal of the day eaten in the morning', '/ˈbrek.fəst/', 'noun', 'A1',
 '[{"en":"I eat breakfast before going to work.","vi":"Tôi ăn sáng trước khi đi làm."}]',
 '["morning meal"]', '["dinner"]', '["have breakfast","make breakfast"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('summer', 'mùa hè', 'the warmest season of the year', '/ˈsʌm.ɚ/', 'noun', 'A1',
 '[{"en":"It is very hot in the summer.","vi":"Trời rất nóng vào mùa hè."}]',
 '[]', '["winter"]', '["summer vacation","in the summer"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('vacation', 'kỳ nghỉ', 'a time when someone does not go to work or school and often travels', '/veɪˈkeɪ.ʃən/', 'noun', 'A1',
 '[{"en":"Our family is going on vacation to Da Nang.","vi":"Gia đình chúng tôi sắp đi nghỉ mát ở Đà Nẵng."}]',
 '["holiday"]', '[]', '["on vacation","summer vacation"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('reservation', 'sự đặt chỗ trước', 'an arrangement to have a room, table, or seat kept for you', '/ˌrez.ɚˈveɪ.ʃən/', 'noun', 'A2',
 '[{"en":"I made a hotel reservation for two nights.","vi":"Tôi đã đặt phòng khách sạn trước cho hai đêm."}]',
 '["booking"]', '["cancellation"]', '["make a reservation","hotel reservation"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('towel', 'khăn tắm / khăn lau', 'a piece of cloth used for drying your body or hands', '/ˈtaʊ.əl/', 'noun', 'A2',
 '[{"en":"Please bring a clean towel to the pool.","vi":"Vui lòng mang theo một chiếc khăn sạch ra hồ bơi."}]',
 '[]', '[]', '["bath towel","paper towel"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('toothbrush', 'bàn chải đánh răng', 'a small brush used for cleaning your teeth', '/ˈtuːθ.brʌʃ/', 'noun', 'A1',
 '[{"en":"Do not forget to pack your toothbrush.","vi":"Đừng quên mang theo bàn chải đánh răng nhé."}]',
 '[]', '[]', '["electric toothbrush","toothpaste and toothbrush"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('pillow', 'cái gối', 'a soft cushion for resting your head when sleeping', '/ˈpɪl.oʊ/', 'noun', 'A2',
 '[{"en":"This pillow is very soft and comfortable.","vi":"Chiếc gối này rất mềm và êm ái."}]',
 '["cushion"]', '[]', '["soft pillow","pillow case"]',
 '', (SELECT id FROM topics WHERE name = 'Nhà cửa'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('allowed', 'được phép', 'having permission to do something', '/əˈlaʊd/', 'adjective', 'A2',
 '[{"en":"Pets are not allowed inside this hotel.","vi":"Thú cưng không được phép vào bên trong khách sạn này."}]',
 '["permitted"]', '["forbidden"]', '["be allowed to"]',
 'Sửa chính tả từ allowend trong danh sách gốc', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('warm', 'ấm áp', 'having a pleasant, comfortable heat', '/wɔːrm/', 'adjective', 'A1',
 '[{"en":"Wear a warm coat when you go outside.","vi":"Hãy mặc một chiếc áo khoác ấm khi ra ngoài."}]',
 '["cozy"]', '["cold","cool"]', '["warm weather","warm water"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('place', 'địa điểm / nơi chốn', 'a particular area, building, or town', '/pleɪs/', 'noun', 'A1',
 '[{"en":"Hoi An is a wonderful place to visit.","vi":"Hội An là một địa điểm tuyệt vời để tham quan."}]',
 '["location","spot"]', '[]', '["quiet place","meeting place"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('travels', 'đi du lịch / các chuyến đi', 'goes from one place to another, especially far away', '/ˈtræv.əlz/', 'verb', 'A1',
 '[{"en":"She travels to many countries for her job.","vi":"Cô ấy đi đến nhiều quốc gia vì công việc."}]',
 '["journeys"]', '["stays"]', '["travels abroad","travels by train"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('under', 'ở bên dưới', 'in or to a position below something', '/ˈʌn.dɚ/', 'preposition', 'A1',
 '[{"en":"The cat is sleeping under the table.","vi":"Con mèo đang ngủ ở bên dưới cái bàn."}]',
 '["below"]', '["on","above"]', '["under the bed","under the table"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('tomato', 'cà chua', 'a soft round red fruit eaten as a vegetable', '/təˈmeɪ.toʊ/', 'noun', 'A1',
 '[{"en":"I need a fresh tomato for the salad.","vi":"Tôi cần một quả cà chua tươi cho món salad."}]',
 '[]', '[]', '["tomato soup","cherry tomato"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('cheese', 'phô mai', 'a yellow or white food made from milk', '/tʃiːz/', 'noun', 'A1',
 '[{"en":"Do you want extra cheese on your pizza?","vi":"Bạn có muốn thêm phô mai lên bánh pizza không?"}]',
 '[]', '[]', '["cheese sandwich","cream cheese"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('salt', 'muối', 'a white substance used to add flavor to food', '/sɔːlt/', 'noun', 'A1',
 '[{"en":"Please add a little salt to the soup.","vi":"Vui lòng thêm một chút muối vào súp."}]',
 '[]', '["sugar"]', '["salt and pepper","pinch of salt"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('onion', 'hành tây', 'a round vegetable with many layers and a strong smell', '/ˈʌn.jən/', 'noun', 'A1',
 '[{"en":"Cutting an onion sometimes makes me cry.","vi":"Thái hành tây đôi khi làm tôi chảy nước mắt."}]',
 '[]', '[]', '["red onion","fried onion"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('vegetable', 'rau củ', 'a plant or part of a plant used as food', '/ˈvedʒ.tə.bəl/', 'noun', 'A1',
 '[{"en":"Carrot is my favorite vegetable.","vi":"Cà rốt là loại rau củ yêu thích của tôi."}]',
 '["veggie"]', '[]', '["green vegetable","vegetable soup"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('meat', 'thịt', 'the flesh of an animal eaten as food', '/miːt/', 'noun', 'A1',
 '[{"en":"He cooks meat with garlic and pepper.","vi":"Anh ấy nấu thịt với tỏi và tiêu."}]',
 '[]', '["vegetable"]', '["red meat","grilled meat"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('bottle', 'cái chai', 'a glass or plastic container with a narrow neck for liquids', '/ˈbɑː.t̬əl/', 'noun', 'A1',
 '[{"en":"She always carries a bottle in her bag.","vi":"Cô ấy luôn mang theo một cái chai trong túi."}]',
 '["container"]', '[]', '["water bottle","glass bottle"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('juice', 'nước ép', 'the liquid that comes from fruit or vegetables', '/dʒuːs/', 'noun', 'A1',
 '[{"en":"I drink a glass of orange juice every morning.","vi":"Tôi uống một ly nước ép cam mỗi sáng."}]',
 '["drink"]', '[]', '["orange juice","apple juice"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('bottle of water', 'chai nước', 'a bottle filled with drinking water', '/ˈbɑː.t̬əl əv ˈwɔː.tɚ/', 'phrase', 'A1',
 '[{"en":"Can I buy a bottle of water, please?","vi":"Làm ơn cho tôi mua một chai nước được không?"}]',
 '[]', '[]', '["a cold bottle of water"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('soap', 'xà phòng', 'a substance used with water for washing and cleaning', '/soʊp/', 'noun', 'A2',
 '[{"en":"Use soap when you wash your hands.","vi":"Hãy dùng xà phòng khi rửa tay."}]',
 '[]', '[]', '["bar of soap","hand soap"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('grandparents', 'ông bà', 'the parents of your mother or father', '/ˈɡræn.per.ənts/', 'noun', 'A1',
 '[{"en":"We visit our grandparents every weekend.","vi":"Chúng tôi đến thăm ông bà vào mỗi cuối tuần."}]',
 '[]', '["grandchildren"]', '["visit grandparents"]',
 '', (SELECT id FROM topics WHERE name = 'Gia đình'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('aunt', 'cô / dì / bác gái', 'the sister of your father or mother, or the wife of your uncle', '/ænt/', 'noun', 'A1',
 '[{"en":"My aunt lives in Hanoi and teaches English.","vi":"Cô của tôi sống ở Hà Nội và dạy tiếng Anh."}]',
 '[]', '["uncle"]', '["my aunt"]',
 '', (SELECT id FROM topics WHERE name = 'Gia đình'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('uncle', 'chú / bác trai / cậu', 'the brother of your father or mother, or the husband of your aunt', '/ˈʌŋ.kəl/', 'noun', 'A1',
 '[{"en":"My uncle gave me a new bicycle.","vi":"Chú của tôi đã tặng tôi một chiếc xe đạp mới."}]',
 '[]', '["aunt"]', '["my uncle"]',
 '', (SELECT id FROM topics WHERE name = 'Gia đình'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('blond', 'tóc vàng', 'having pale yellow or gold hair', '/blɑːnd/', 'adjective', 'A2',
 '[{"en":"She has long blond hair and blue eyes.","vi":"Cô ấy có mái tóc vàng dài và đôi mắt xanh."}]',
 '["fair"]', '["dark"]', '["blond hair"]',
 '', (SELECT id FROM topics WHERE name = 'Gia đình'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('picture', 'bức tranh / bức ảnh', 'a painting, drawing, or photograph', '/ˈpɪk.tʃɚ/', 'noun', 'A1',
 '[{"en":"There is a nice picture on the living room wall.","vi":"Có một bức tranh đẹp trên tường phòng khách."}]',
 '["photo","painting"]', '[]', '["take a picture","draw a picture"]',
 '', (SELECT id FROM topics WHERE name = 'Nhà cửa'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('those pictures', 'những bức ảnh kia', 'multiple pictures that are not right next to you', '/ðoʊz ˈpɪk.tʃɚz/', 'phrase', 'A1',
 '[{"en":"Look at those pictures from our summer trip.","vi":"Hãy nhìn những bức ảnh kia từ chuyến đi mùa hè của chúng ta."}]',
 '[]', '["these pictures"]', '[]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('guitar', 'đàn ghi-ta', 'a musical instrument with strings played with the fingers or a pick', '/ɡɪˈtɑːr/', 'noun', 'A1',
 '[{"en":"He is learning to play the guitar.","vi":"Anh ấy đang học chơi đàn ghi-ta."}]',
 '[]', '[]', '["play the guitar","acoustic guitar"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('plant', 'cây cảnh / thực vật', 'a living thing that grows in soil and has leaves and roots', '/plænt/', 'noun', 'A1',
 '[{"en":"Remember to water the green plant by the window.","vi":"Nhớ tưới cây xanh bên cửa sổ nhé."}]',
 '["flower"]', '[]', '["water a plant","house plant"]',
 '', (SELECT id FROM topics WHERE name = 'Nhà cửa'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('poster', 'áp phích / tranh treo tường', 'a large printed picture or notice put on a wall', '/ˈpoʊ.stɚ/', 'noun', 'A2',
 '[{"en":"He put a soccer poster on his bedroom wall.","vi":"Cậu ấy dán một tấm áp phích bóng đá lên tường phòng ngủ."}]',
 '["banner"]', '[]', '["movie poster","wall poster"]',
 '', (SELECT id FROM topics WHERE name = 'Nhà cửa'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('right here', 'ngay tại đây', 'in this exact place', '/raɪt hɪr/', 'phrase', 'A1',
 '[{"en":"Your keys are right here on the desk.","vi":"Chìa khóa của bạn ở ngay tại đây trên bàn làm việc."}]',
 '["here"]', '["over there"]', '["wait right here"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('wait', 'chờ đợi', 'to stay in a place until someone arrives or something happens', '/weɪt/', 'verb', 'A1',
 '[{"en":"Please wait for me at the door.","vi":"Vui lòng đợi tôi ở cửa nhé."}]',
 '["stay"]', '["leave"]', '["wait for","wait a minute"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('these', 'những cái này', 'plural form of this; things or people near you', '/ðiːz/', 'determiner', 'A1',
 '[{"en":"These apples are very sweet.","vi":"Những quả táo này rất ngọt."}]',
 '[]', '["those"]', '["these days","these things"]',
 'Số nhiều của this (this -> these)', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('those', 'những cái kia', 'plural form of that; things or people farther away', '/ðoʊz/', 'determiner', 'A1',
 '[{"en":"Who are those people across the street?","vi":"Những người kia bên kia đường là ai vậy?"}]',
 '[]', '["these"]', '["those days","those shoes"]',
 'Số nhiều của that (that -> those)', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('lost', 'bị lạc / bị mất', 'unable to find your way, or not knowing where something is', '/lɔːst/', 'adjective', 'A2',
 '[{"en":"We got lost in the old town.","vi":"Chúng tôi bị lạc ở khu phố cổ."}]',
 '["missing"]', '["found"]', '["get lost","lost key"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('what kind of', 'loại nào / kiểu gì', 'used to ask about the type or sort of something', '/wʌt kaɪnd əv/', 'phrase', 'A1',
 '[{"en":"What kind of music do you like?","vi":"Bạn thích thể loại nhạc nào?"}]',
 '["what type of"]', '[]', '["what kind of food"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('glove', 'găng tay', 'a piece of clothing that covers your hand and fingers', '/ɡlʌv/', 'noun', 'A2',
 '[{"en":"I lost one warm glove in the snow.","vi":"Tôi làm mất một chiếc găng tay ấm ngoài tuyết."}]',
 '[]', '[]', '["a pair of gloves","winter glove"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('dirt', 'bụi bẩn / đất', 'dust, mud, or soil on something', '/dɜːrt/', 'noun', 'A2',
 '[{"en":"Wash the dirt off your shoes before coming in.","vi":"Rửa sạch bụi đất trên giày trước khi vào nhà."}]',
 '["dust","mud"]', '["cleanliness"]', '["clean the dirt"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('plate', 'cái đĩa', 'a flat round dish used for serving food', '/pleɪt/', 'noun', 'A1',
 '[{"en":"Put the bread on a clean plate.","vi":"Đặt bánh mì lên một cái đĩa sạch."}]',
 '["dish"]', '[]', '["dinner plate","a plate of"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('bowl', 'cái bát / tô', 'a deep round dish used for soup, rice, or cereal', '/boʊl/', 'noun', 'A1',
 '[{"en":"I would like a bowl of hot noodles.","vi":"Tôi muốn một tô mì nóng."}]',
 '["dish"]', '[]', '["a bowl of soup","rice bowl"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('backpack', 'ba lô', 'a bag carried on your back when traveling or going to school', '/ˈbæk.pæk/', 'noun', 'A2',
 '[{"en":"He packed his laptop and books in his backpack.","vi":"Cậu ấy xếp máy tính xách tay và sách vào ba lô."}]',
 '["rucksack"]', '[]', '["school backpack","travel backpack"]',
 '', (SELECT id FROM topics WHERE name = 'Du lịch'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('glasses', 'kính mắt', 'two lenses in a frame worn in front of the eyes to help you see', '/ˈɡlæs.ɪz/', 'noun', 'A1',
 '[{"en":"My dad needs his glasses to read the newspaper.","vi":"Bố tôi cần đeo kính mắt để đọc báo."}]',
 '["eyeglasses"]', '[]', '["wear glasses","sunglasses"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('t-shirt', 'áo thun / áo phông', 'a casual short-sleeved shirt without a collar', '/ˈtiː.ʃɜːrt/', 'noun', 'A1',
 '[{"en":"She is wearing a white t-shirt and jeans.","vi":"Cô ấy đang mặc một chiếc áo thun trắng và quần bò."}]',
 '["tee"]', '["suit"]', '["cotton t-shirt"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('dress', 'váy liền / đầm', 'a piece of clothing for women or girls that covers the body and legs', '/dres/', 'noun', 'A1',
 '[{"en":"She bought a pretty red dress for the party.","vi":"Cô ấy đã mua một chiếc váy đỏ xinh xắn cho bữa tiệc."}]',
 '["gown"]', '[]', '["wear a dress","summer dress"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('purple', 'màu tím', 'a color made by mixing red and blue', '/ˈpɜːr.pəl/', 'adjective', 'A1',
 '[{"en":"My favorite bag is purple.","vi":"Chiếc túi yêu thích của tôi có màu tím."}]',
 '["violet"]', '[]', '["purple flower","dark purple"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('orange', 'quả cam / màu cam', 'a round sweet citrus fruit, or its bright reddish-yellow color', '/ˈɔːr.ɪndʒ/', 'noun', 'A1',
 '[{"en":"Would you like a fresh orange?","vi":"Bạn có muốn ăn một quả cam tươi không?"}]',
 '[]', '[]', '["orange juice","peel an orange"]',
 '', (SELECT id FROM topics WHERE name = 'Ẩm thực'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('boot', 'giày bốt / ủng', 'a strong shoe that covers the foot and ankle', '/buːt/', 'noun', 'A2',
 '[{"en":"This leather boot keeps your foot dry in the rain.","vi":"Chiếc giày bốt da này giữ chân bạn khô ráo khi trời mưa."}]',
 '[]', '["sandal"]', '["winter boot","leather boot"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('medium', 'cỡ vừa / trung bình', 'in the middle between small and large', '/ˈmiː.di.əm/', 'adjective', 'A2',
 '[{"en":"Do you have this jacket in medium size?","vi":"Bạn có chiếc áo khoác này cỡ vừa không?"}]',
 '["average"]', '["small","large"]', '["medium size"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('see', 'nhìn thấy / gặp', 'to notice with your eyes, or to meet someone', '/siː/', 'verb', 'A1',
 '[{"en":"I can see the mountains from my window.","vi":"Tôi có thể nhìn thấy những ngọn núi từ cửa sổ."}]',
 '["look","view"]', '[]', '["see you soon","see a doctor"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('shampoo', 'dầu gội đầu', 'a liquid soap used for washing your hair', '/ʃæmˈpuː/', 'noun', 'A2',
 '[{"en":"We need to buy a new bottle of shampoo.","vi":"Chúng ta cần mua một chai dầu gội đầu mới."}]',
 '[]', '[]', '["bottle of shampoo","wash hair with shampoo"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('twenty', 'số hai mươi (20)', 'the number 20', '/ˈtwen.ti/', 'number', 'A1',
 '[{"en":"This book costs twenty dollars.","vi":"Cuốn sách này có giá hai mươi đô la."}]',
 '[]', '[]', '["twenty minutes","twenty dollars"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('costs', 'có giá / tốn', 'has a price of a certain amount of money', '/kɔːsts/', 'verb', 'A1',
 '[{"en":"A cup of coffee here costs two dollars.","vi":"Một tách cà phê ở đây có giá hai đô la."}]',
 '["is priced at"]', '[]', '["how much it costs"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('jean', 'vải bò / quần jean', 'strong cotton cloth used for making trousers', '/dʒiːn/', 'noun', 'A1',
 '[{"en":"I bought a blue jean jacket yesterday.","vi":"Hôm qua tôi đã mua một chiếc áo khoác vải bò màu xanh."}]',
 '["denim"]', '[]', '["blue jean","jean jacket"]',
 '', (SELECT id FROM topics WHERE name = 'Mua sắm'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now')),

('so many', 'rất nhiều (đếm được)', 'a very large number of people or things', '/soʊ ˈmen.i/', 'phrase', 'A1',
 '[{"en":"There are so many people at the market today.","vi":"Hôm nay có rất nhiều người ở chợ."}]',
 '["a lot of"]', '["few"]', '["so many things","so many people"]',
 '', (SELECT id FROM topics WHERE name = 'Hàng ngày'), 'new', 0, 0, 0, 0, datetime('now'), datetime('now'), datetime('now'));
